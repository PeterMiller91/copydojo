<?php
// Copy Dojo – Backend für Plesk (PHP 7.4+, keine Zusatzpakete).
// Routen: api.php?r=auth | me | admin | coach | status
// Daten: JSON-Dateien im Datenordner (Standard: ein Ordner ÜBER dem Webverzeichnis).

declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

// ---------- Konfiguration ----------
function cfg(string $k, $def = null) {
    static $c = null;
    if ($c === null) {
        $c = [];
        foreach ([dirname(__DIR__) . '/dojo-config.php', __DIR__ . '/config.php'] as $f) {
            if (is_file($f)) { $x = include $f; if (is_array($x)) { $c = $x; break; } }
        }
    }
    $env = getenv($k);
    if ($env !== false && $env !== '') return $env;
    return (isset($c[$k]) && $c[$k] !== '') ? $c[$k] : $def;
}

function out($b, int $code = 200): void { http_response_code($code); echo json_encode($b, JSON_UNESCAPED_UNICODE); exit; }

// ---------- Datenablage ----------
function dataDir(): string {
    static $d = null;
    if ($d !== null) return $d;
    $cands = array_filter([cfg('DATA_DIR'), dirname(__DIR__) . '/dojo-data', __DIR__ . '/dojo-data']);
    foreach ($cands as $p) {
        if ((is_dir($p) || @mkdir($p, 0750, true)) && is_writable($p)) {
            foreach (['users', 'state', 'rl'] as $s) if (!is_dir("$p/$s")) @mkdir("$p/$s", 0750, true);
            if (!is_file("$p/.htaccess")) @file_put_contents("$p/.htaccess", "Require all denied\nDeny from all\n");
            return $d = $p;
        }
    }
    out(['error' => 'storage'], 500);
}
// Dateien enden auf .php und beginnen mit exit: selbst wenn sie im Web liegen, gibt der Server nichts preis.
const GUARD = "<?php exit; ?>\n";
function path(string $key): string { return dataDir() . '/' . $key . '.json.php'; }
function get(string $key) {
    $f = path($key);
    if (!is_file($f)) return null;
    $t = (string) @file_get_contents($f);
    if (strpos($t, GUARD) === 0) $t = substr($t, strlen(GUARD));
    $v = json_decode($t, true);
    return is_array($v) ? $v : null;
}
function put(string $key, array $v): void {
    $f = path($key); $tmp = $f . '.' . bin2hex(random_bytes(4)) . '.tmp';
    if (@file_put_contents($tmp, GUARD . json_encode($v, JSON_UNESCAPED_UNICODE), LOCK_EX) === false || !@rename($tmp, $f)) {
        @unlink($tmp); out(['error' => 'storage'], 500);
    }
}
function createNew(string $key, array $v): bool {
    $h = @fopen(path($key), 'x');
    if (!$h) return false;
    fwrite($h, GUARD . json_encode($v, JSON_UNESCAPED_UNICODE)); fclose($h);
    return true;
}
function del(string $key): void { $f = path($key); if (is_file($f)) @unlink($f); }
function allUsers(): array {
    $r = [];
    foreach (glob(dataDir() . '/users/*.json.php') ?: [] as $f) {
        $u = get('users/' . basename($f, '.json.php'));
        if ($u) $r[] = $u;
    }
    usort($r, function ($a, $b) { return strcmp($a['created'], $b['created']); });
    return $r;
}

// ---------- Hilfen ----------
function body(): array {
    $t = (string) file_get_contents('php://input');
    if (strlen($t) > 3000000) out(['error' => 'too_large'], 413);
    $v = $t === '' ? [] : json_decode($t, true);
    return is_array($v) ? $v : [];
}
function normId(string $n): string { return preg_replace('/\s+/u', '-', mb_strtolower(trim($n), 'UTF-8')); }
function validId(string $id): bool { return (bool) preg_match('/^[a-z0-9äöüß._-]{3,30}$/u', $id) && strpos($id, '..') === false; }
function pub(array $u): array { return ['id' => $u['id'], 'name' => $u['name'], 'admin' => !empty($u['admin']), 'created' => $u['created'], 'mustChange' => !empty($u['mustChange'])]; }
function b64u(string $s): string { return rtrim(strtr(base64_encode($s), '+/', '-_'), '='); }
function b64d(string $s): string { return (string) base64_decode(strtr($s, '-_', '+/')); }
function secret(): string {
    $s = (string) cfg('SESSION_SECRET', '');
    if (strlen($s) < 16) out(['error' => 'config', 'message' => 'SESSION_SECRET fehlt in der Konfiguration.'], 500);
    return $s;
}
function sign(array $u): string {
    $p = b64u(json_encode(['u' => $u['id'], 'v' => (int) ($u['tv'] ?? 0), 'exp' => time() + 30 * 86400]));
    return $p . '.' . b64u(hash_hmac('sha256', $p, secret(), true));
}
function tokenUser(): ?array {
    $t = $_SERVER['HTTP_X_DOJO_TOKEN'] ?? '';
    if ($t === '') {
        $h = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        if (stripos($h, 'Bearer ') === 0) $t = substr($h, 7);
    }
    $parts = explode('.', $t);
    if (count($parts) !== 2) return null;
    if (!hash_equals(b64u(hash_hmac('sha256', $parts[0], secret(), true)), $parts[1])) return null;
    $o = json_decode(b64d($parts[0]), true);
    if (!is_array($o) || ($o['exp'] ?? 0) < time() || !validId((string) ($o['u'] ?? ''))) return null;
    $u = get('users/' . $o['u']);
    return ($u && (int) ($u['tv'] ?? 0) === (int) ($o['v'] ?? 0)) ? $u : null;
}
function setPw(array &$u, string $pw): void { $u['hash'] = password_hash($pw, PASSWORD_DEFAULT); $u['tv'] = (int) ($u['tv'] ?? 0) + 1; }
function tempPw(): string {
    $w = ['feder', 'tinte', 'hook', 'satz', 'zeile', 'kopf', 'brief', 'story', 'angebot', 'leser'];
    return $w[random_int(0, 9)] . '-' . $w[random_int(0, 9)] . '-' . random_int(1000, 9999);
}
function rateLimit(int $max = 60): void {
    $key = 'rl/' . sha1(($_SERVER['REMOTE_ADDR'] ?? 'x') . date('YmdHi'));
    $f = path($key); $h = @fopen($f, 'c+');
    if (!$h) return;
    flock($h, LOCK_EX);
    $n = (int) trim(substr((string) stream_get_contents($h), strlen(GUARD))) + 1;
    ftruncate($h, 0); rewind($h); fwrite($h, GUARD . $n); flock($h, LOCK_UN); fclose($h);
    if (mt_rand(1, 50) === 1) foreach (glob(dataDir() . '/rl/*.json.php') ?: [] as $old) if (filemtime($old) < time() - 300) @unlink($old);
    if ($n > $max) out(['error' => 'rate_limited'], 429);
}

// ---------- Routen ----------
function auth(): void {
    $b = body();
    $id = normId((string) ($b['name'] ?? '')); $pw = (string) ($b['password'] ?? '');
    $action = $b['action'] ?? '';
    if ($action === 'register') {
        $invite = (string) cfg('APP_PASSWORD', '');
        if ($invite !== '' && !hash_equals($invite, trim((string) ($b['invite'] ?? '')))) out(['error' => 'invite'], 400);
        if (!validId($id)) out(['error' => 'name'], 400);
        if (strlen($pw) < 6) out(['error' => 'password'], 400);
        $first = count(glob(dataDir() . '/users/*.json.php') ?: []) === 0;
        $u = ['id' => $id, 'name' => mb_substr(trim((string) $b['name']), 0, 40, 'UTF-8'), 'admin' => $first, 'created' => gmdate('c'), 'tv' => 0, 'mustChange' => false];
        $u['hash'] = password_hash($pw, PASSWORD_DEFAULT);
        if (!createNew('users/' . $id, $u)) out(['error' => 'exists'], 409);
        del('state/' . $id);
        out(['token' => sign($u), 'user' => pub($u)]);
    }
    if ($action === 'login') {
        $u = validId($id) ? get('users/' . $id) : null;
        if (!$u || !password_verify($pw, (string) $u['hash'])) out(['error' => 'login'], 401);
        out(['token' => sign($u), 'user' => pub($u)]);
    }
    if ($action === 'recover' || $action === 'names') {
        $code = (string) cfg('RESET_CODE', '');
        if ($code === '') out(['error' => 'no_recovery'], 400);
        if (!hash_equals($code, trim((string) ($b['code'] ?? '')))) out(['error' => 'recover_code'], 401);
        if ($action === 'names') out(['users' => array_map(function ($u) { return ['id' => $u['id'], 'name' => $u['name'], 'admin' => !empty($u['admin']), 'created' => $u['created']]; }, allUsers())]);
        $u = validId($id) ? get('users/' . $id) : null;
        if (!$u) out(['error' => count(allUsers()) ? 'no_user' : 'no_users'], 404);
        if (strlen($pw) < 6) out(['error' => 'password'], 400);
        setPw($u, $pw); $u['mustChange'] = false; $u['admin'] = true;
        put('users/' . $u['id'], $u);
        out(['token' => sign($u), 'user' => pub($u)]);
    }
    out(['error' => 'bad_request'], 400);
}

function me(): void {
    $u = tokenUser();
    if (!$u) out(['error' => 'auth'], 401);
    $m = $_SERVER['REQUEST_METHOD'];
    if ($m === 'GET') out(['user' => pub($u), 'state' => get('state/' . $u['id'])]);
    $b = body();
    if ($m === 'PUT') {
        if (!isset($b['state']) || !is_array($b['state'])) out(['error' => 'bad_request'], 400);
        $s = $b['state']; $s['updated'] = gmdate('c');
        put('state/' . $u['id'], $s);
        out(['ok' => true]);
    }
    $a = $b['action'] ?? '';
    if ($a === 'password') {
        if (!password_verify((string) ($b['old'] ?? ''), (string) $u['hash'])) out(['error' => 'login'], 401);
        if (strlen((string) ($b['new'] ?? '')) < 6) out(['error' => 'password'], 400);
        setPw($u, (string) $b['new']); $u['mustChange'] = false;
        put('users/' . $u['id'], $u);
        out(['ok' => true, 'token' => sign($u), 'user' => pub($u)]);
    }
    if ($a === 'delete') {
        if (!password_verify((string) ($b['password'] ?? ''), (string) $u['hash'])) out(['error' => 'login'], 401);
        del('users/' . $u['id']); del('state/' . $u['id']);
        out(['ok' => true]);
    }
    out(['error' => 'bad_request'], 400);
}

function admin(): void {
    $u = tokenUser();
    if (!$u) out(['error' => 'auth'], 401);
    if (empty($u['admin'])) out(['error' => 'forbidden'], 400);
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $rows = [];
        foreach (allUsers() as $x) {
            $s = get('state/' . $x['id']) ?: [];
            $hist = array_values(array_filter(is_array($s['hist'] ?? null) ? $s['hist'] : [], function ($h) { return empty($h['ex']); }));
            $last = array_slice($hist, 0, 10);
            $avg = count($last) ? (int) round(array_sum(array_map(function ($h) { return (float) ($h['s'] ?? 0); }, $last)) / count($last)) : null;
            $rows[] = pub($x) + ['week' => (int) ($s['week'] ?? 1), 'day' => (int) ($s['day'] ?? 1), 'passed' => is_array($s['passed'] ?? null) ? count($s['passed']) : 0,
                'texts' => count($hist), 'avg' => $avg, 'xp' => (int) ($s['xp'] ?? 0), 'updated' => $s['updated'] ?? null];
        }
        out(['users' => $rows, 'inviteSet' => cfg('APP_PASSWORD', '') !== '']);
    }
    $b = body();
    if (($b['action'] ?? '') === 'create') {
        $nid = normId((string) ($b['name'] ?? ''));
        if (!validId($nid)) out(['error' => 'name'], 400);
        $pw = tempPw();
        $n = ['id' => $nid, 'name' => mb_substr(trim((string) $b['name']), 0, 40, 'UTF-8'), 'admin' => !empty($b['admin']), 'created' => gmdate('c'), 'tv' => 0, 'mustChange' => true];
        $n['hash'] = password_hash($pw, PASSWORD_DEFAULT);
        if (!createNew('users/' . $nid, $n)) out(['error' => 'exists'], 409);
        del('state/' . $nid);
        out(['ok' => true, 'user' => pub($n), 'password' => $pw]);
    }
    $id = normId((string) ($b['id'] ?? ''));
    $t = validId($id) ? get('users/' . $id) : null;
    if (!$t) out(['error' => 'not_found'], 404);
    $a = $b['action'] ?? '';
    if ($a === 'reset') { del('state/' . $t['id']); out(['ok' => true]); }
    if ($a === 'setpw') { $pw = tempPw(); setPw($t, $pw); $t['mustChange'] = true; put('users/' . $t['id'], $t); out(['ok' => true, 'password' => $pw]); }
    if ($t['id'] === $u['id']) out(['error' => 'self'], 400);
    if ($a === 'delete') { del('users/' . $t['id']); del('state/' . $t['id']); out(['ok' => true]); }
    if ($a === 'admin') { $t['admin'] = empty($t['admin']); put('users/' . $t['id'], $t); out(['ok' => true]); }
    out(['error' => 'bad_request'], 400);
}

function coach(): void {
    if (!tokenUser()) out(['error' => 'auth'], 401);
    $key = (string) cfg('ANTHROPIC_API_KEY', '');
    if ($key === '') out(['error' => 'no_ai'], 503);
    if (!function_exists('curl_init')) out(['error' => 'no_ai', 'message' => 'PHP-Erweiterung curl fehlt.'], 503);
    $prompt = (string) (body()['prompt'] ?? '');
    if (mb_strlen($prompt) < 10 || mb_strlen($prompt) > 20000) out(['error' => 'bad_request'], 400);
    @set_time_limit(180);
    $model = (string) cfg('COACH_MODEL', 'claude-opus-5-5');
    $req = [
        'model' => $model,
        'max_tokens' => 8000,
        'output_config' => ['effort' => (string) cfg('COACH_EFFORT', 'low')],
        'fallbacks' => 'default',
        'messages' => [['role' => 'user', 'content' => $prompt]],
    ];
    $ch = curl_init('https://api.anthropic.com/v1/messages');
    curl_setopt_array($ch, [
        CURLOPT_POST => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 170,
        CURLOPT_CONNECTTIMEOUT => 15,
        CURLOPT_HTTPHEADER => [
            'content-type: application/json',
            'x-api-key: ' . $key,
            'anthropic-version: 2026-10-21',
            'anthropic-beta: server-side-fallback-2026-07-01',
        ],
        CURLOPT_POSTFIELDS => json_encode($req, JSON_UNESCAPED_UNICODE),
    ]);
    $raw = curl_exec($ch);
    $status = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    if ($raw === false) { error_log('copydojo coach curl: ' . $err); out(['error' => 'upstream'], 502); }
    $res = json_decode((string) $raw, true);
    if ($status === 429 || $status === 529) out(['error' => 'rate_limited'], 429);
    if ($status !== 200 || !is_array($res)) {
        error_log('copydojo coach http ' . $status . ': ' . substr((string) $raw, 0, 500));
        out(['error' => 'upstream'], 502);
    }
    if (($res['stop_reason'] ?? '') === 'refusal') out(['error' => 'refusal'], 422);
    $text = '';
    foreach (($res['content'] ?? []) as $blk) if (($blk['type'] ?? '') === 'text') $text .= (string) ($blk['text'] ?? '');
    out(['text' => $text]);
}

function status(): void {
    $writable = false;
    foreach (array_filter([cfg('DATA_DIR'), dirname(__DIR__) . '/dojo-data', __DIR__ . '/dojo-data']) as $p) {
        if ((is_dir($p) || @mkdir($p, 0750, true)) && is_writable($p)) { $writable = $p === __DIR__ . '/dojo-data' ? 'im Webordner (geschützt)' : 'außerhalb des Webordners'; break; }
    }
    out([
        'ok' => true,
        'php' => PHP_VERSION,
        'curl' => function_exists('curl_init'),
        'mbstring' => function_exists('mb_strtolower'),
        'storage' => $writable ?: false,
        'sessionSecret' => strlen((string) cfg('SESSION_SECRET', '')) >= 16,
        'inviteCode' => cfg('APP_PASSWORD', '') !== '',
        'resetCode' => cfg('RESET_CODE', '') !== '',
        'ai' => cfg('ANTHROPIC_API_KEY', '') !== '',
        'model' => (string) cfg('COACH_MODEL', 'claude-opus-5-5'),
        'accounts' => $writable ? count(glob(dataDir() . '/users/*.json.php') ?: []) : null,
    ]);
}

$r = $_GET['r'] ?? '';
if ($r === 'status') status();
if (version_compare(PHP_VERSION, '7.4.0', '<')) out(['error' => 'php'], 500);
rateLimit((int) cfg('RATE_LIMIT', 60));
switch ($r) {
    case 'auth': if ($_SERVER['REQUEST_METHOD'] === 'POST') auth(); break;
    case 'me': me(); break;
    case 'admin': admin(); break;
    case 'coach': if ($_SERVER['REQUEST_METHOD'] === 'POST') coach(); break;
}
out(['error' => 'not_found'], 404);
