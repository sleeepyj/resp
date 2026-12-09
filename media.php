<?php
/* Serves uploaded avatars/banners to logged-in users only. Direct access to /uploads is denied. */
require __DIR__ . '/includes/bootstrap.php';
$ek = cfg('external_session_key');
if (empty($_SESSION['chat_uid']) && !($ek && !empty($_SESSION[$ek]))) { http_response_code(403); exit; }
$f = (string)($_GET['f'] ?? '');
if (!preg_match('/^[a-f0-9]{32}\.(jpg|png|webp|gif|pdf|txt|doc|docx|xls|xlsx|ppt|pptx|zip|7z|rar|csv|json|md|rtf|odt|ods|odp|mp4|mov|bin|webm|ogg|oga|opus|m4a|mp3|wav|aac|flac|3gp|amr)$/', $f, $m)) { http_response_code(404); exit; }
$path = __DIR__ . '/uploads/' . $f;
if (!is_file($path)) { http_response_code(404); exit; }
session_write_close();
$types = ['jpg'=>'image/jpeg','png'=>'image/png','webp'=>'image/webp','gif'=>'image/gif','pdf'=>'application/pdf','txt'=>'text/plain','doc'=>'application/msword','docx'=>'application/vnd.openxmlformats-officedocument.wordprocessingml.document','xls'=>'application/vnd.ms-exexcel','xlsx'=>'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','ppt'=>'application/vnd.ms-powerpoint','pptx'=>'application/vnd.openxmlformats-officedocument.presentationml.presentation','zip'=>'application/zip','bin'=>'application/octet-stream','webm'=>'audio/webm','ogg'=>'audio/ogg','m4a'=>'audio/mp4','mp3'=>'audio/mpeg','wav'=>'audio/wav','oga'=>'audio/ogg','opus'=>'audio/ogg','aac'=>'audio/aac','flac'=>'audio/flac','3gp'=>'audio/3gpp','amr'=>'audio/amr','mp4'=>'video/mp4','mov'=>'video/quicktime','7z'=>'application/x-7z-compressed','rar'=>'application/vnd.rar','csv'=>'text/csv','json'=>'application/json','md'=>'text/markdown','rtf'=>'application/rtf','odt'=>'application/vnd.oasis.opendocument.text','ods'=>'application/vnd.oasis.opendocument.spreadsheet','odp'=>'application/vnd.oasis.opendocument.presentation'];
header('Content-Type: ' . $types[$m[1]]);
if (!in_array($m[1], ['jpg','png','webp','gif','webm','ogg','oga','opus','m4a','mp3','wav','aac','flac','3gp','amr','mp4','mov'], true)) header('Content-Disposition: attachment; filename=download.' . $m[1]);
header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'none'");
header('Cache-Control: private, max-age=604800, immutable');
header('Accept-Ranges: bytes');
$size = filesize($path); $start = 0; $end = $size - 1;
if (isset($_SERVER['HTTP_RANGE']) && preg_match('/bytes=(\d*)-(\d*)/', $_SERVER['HTTP_RANGE'], $rm)) {
    if ($rm[1] === '' && $rm[2] !== '') { $start = max(0, $size - (int)$rm[2]); }
    else { $start = (int)$rm[1]; if ($rm[2] !== '') $end = min($end, (int)$rm[2]); }
    if ($start > $end || $start >= $size) { http_response_code(416); header("Content-Range: bytes */$size"); exit; }
    http_response_code(206);
    header("Content-Range: bytes $start-$end/$size");
}
header('Content-Length: ' . ($end - $start + 1));
$fh = fopen($path, 'rb'); fseek($fh, $start); $left = $end - $start + 1;
while ($left > 0 && !feof($fh)) { $chunk = fread($fh, min(8192, $left)); echo $chunk; $left -= strlen($chunk); }
fclose($fh);
