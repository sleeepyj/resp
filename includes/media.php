<?php
/* Safe image uploads. Files live in /uploads (denied by .htaccess) and are only served by media.php to logged-in users. */
function uploads_dir() {
    $d = __DIR__ . '/../uploads';
    if (!is_dir($d)) @mkdir($d, 0755, true);
    if (!is_file($d . '/.htaccess')) @file_put_contents($d . '/.htaccess', "Options -Indexes\n<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nOrder allow,deny\nDeny from all\n</IfModule>\n");
    if (!is_file($d . '/index.html')) @file_put_contents($d . '/index.html', '');
    if (!is_dir($d) || !is_writable($d)) throw new RuntimeException('The uploads folder is not writable. Create an "uploads" folder in htdocs and set permissions to 755.');
    return $d;
}

/** Validate + re-encode an uploaded image. $kind: avatar | icon | banner. Returns the stored file name. */
function save_image($f, $kind) {
    $lim = ['avatar' => [2, 64, 4096, 64, 4096], 'icon' => [2, 64, 4096, 64, 4096], 'banner' => [4, 300, 6000, 100, 3000]];
    list($maxMb, $minW, $maxW, $minH, $maxH) = $lim[$kind];
    $err = is_array($f) ? ($f['error'] ?? UPLOAD_ERR_NO_FILE) : UPLOAD_ERR_NO_FILE;
    if ($err === UPLOAD_ERR_INI_SIZE || $err === UPLOAD_ERR_FORM_SIZE) throw new RuntimeException("That image is too large for the server (max $maxMb MB).");
    if ($err !== UPLOAD_ERR_OK) throw new RuntimeException('The upload failed. Please try again.');
    if (!is_uploaded_file($f['tmp_name'])) throw new RuntimeException('Invalid upload.');
    if ($f['size'] > $maxMb * 1048576) throw new RuntimeException("Image is too large. Maximum size is $maxMb MB.");
    $info = @getimagesize($f['tmp_name']);
    if (!$info) throw new RuntimeException('That file is not a valid image. Use JPEG, PNG or WebP.');
    $types = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'];
    if (!isset($types[$info[2]])) throw new RuntimeException('Unsupported image type. Use JPEG, PNG or WebP.');
    list($w, $h) = $info;
    if ($w < $minW || $h < $minH) throw new RuntimeException("Image is too small. Minimum size is {$minW}x{$minH} pixels.");
    if ($w > $maxW || $h > $maxH || $w * $h > 12000000) throw new RuntimeException('Image dimensions are too large. Resize it and try again.');
    $dir = uploads_dir();
    $base = bin2hex(random_bytes(16));
    if (function_exists('imagecreatefromstring') && function_exists('imagecreatetruecolor')) {
        $src = @imagecreatefromstring(file_get_contents($f['tmp_name']));
        if (!$src) throw new RuntimeException('Could not read that image.');
        list($tw, $th) = $kind === 'banner' ? [1200, 400] : [256, 256];
        $scale = max($tw / $w, $th / $h); $sw = $tw / $scale; $sh = $th / $scale;
        $dst = imagecreatetruecolor($tw, $th);
        imagealphablending($dst, false); imagesavealpha($dst, true);
        imagefill($dst, 0, 0, imagecolorallocatealpha($dst, 0, 0, 0, 127));
        imagecopyresampled($dst, $src, 0, 0, (int)(($w - $sw) / 2), (int)(($h - $sh) / 2), $tw, $th, (int)$sw, (int)$sh);
        if (function_exists('imagewebp')) { $ext = 'webp'; $ok = @imagewebp($dst, "$dir/$base.$ext", 85); }
        elseif ($kind === 'banner') { $ext = 'jpg'; $ok = @imagejpeg($dst, "$dir/$base.$ext", 85); }
        else { $ext = 'png'; $ok = @imagepng($dst, "$dir/$base.$ext", 6); }
        imagedestroy($src); imagedestroy($dst);
        if (!$ok) throw new RuntimeException('Could not save the image.');
    } else {
        $ext = $types[$info[2]];
        if (!move_uploaded_file($f['tmp_name'], "$dir/$base.$ext")) throw new RuntimeException('Could not save the image.');
    }
    @chmod("$dir/$base.$ext", 0644);
    return "$base.$ext";
}
function delete_media($name) {
    if ($name && preg_match('/^[a-f0-9]{32}\.(jpg|png|webp)$/', $name)) @unlink(__DIR__ . '/../uploads/' . $name);
}
