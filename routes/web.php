<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

/*
| Écrans de l'ERP (React via Inertia). Chaque fichier
| resources/js/pages/<chemin>/page.tsx devient la page /<chemin> ;
| un dossier [id] devient un paramètre de route {id}.
|
| Les écrans ne contiennent aucune donnée : elles sont chargées depuis l'API
| (/api/...) après authentification, avec contrôle des droits par module.
*/

Route::redirect('/', '/login');

$pagesDir = resource_path('js/pages');
$files = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($pagesDir, FilesystemIterator::SKIP_DOTS));

foreach ($files as $file) {
    if ($file->getFilename() !== 'page.tsx') {
        continue;
    }

    $name = str_replace('\\', '/', substr($file->getPath(), strlen($pagesDir) + 1));
    $uri = preg_replace('/\[(\w+)\]/', '{$1}', $name);

    Route::get($uri, fn (Request $request) => Inertia::render($name, $request->route()->parameters()));
}
