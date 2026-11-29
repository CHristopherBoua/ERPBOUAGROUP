<?php

namespace App\Support;

use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Export tabulaire côté serveur.
 *  - csv  : séparateur « ; » + BOM UTF-8 (ouverture directe dans Excel FR)
 *  - xlsx : tableur SpreadsheetML (.xls) lisible par Excel / LibreOffice sans dépendance
 */
class Exporter
{
    public static function download(array $rows, string $filename, string $format = 'csv'): StreamedResponse
    {
        $rows = array_map(fn ($r) => self::flatten(Keys::toCamel($r)), $rows);
        $headers = $rows ? array_keys(array_merge(...$rows)) : [];

        if ($format === 'xlsx' || $format === 'xls') {
            return response()->streamDownload(function () use ($rows, $headers) {
                echo '<?xml version="1.0" encoding="UTF-8"?>'."\n";
                echo '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">';
                echo '<Styles><Style ss:ID="h"><Font ss:Bold="1"/><Interior ss:Color="#DC5E13" ss:Pattern="Solid"/></Style></Styles>';
                echo '<Worksheet ss:Name="Export"><Table>';
                echo '<Row>';
                foreach ($headers as $h) {
                    echo '<Cell ss:StyleID="h"><Data ss:Type="String">'.e(Str::headline($h)).'</Data></Cell>';
                }
                echo '</Row>';
                foreach ($rows as $row) {
                    echo '<Row>';
                    foreach ($headers as $h) {
                        $v = $row[$h] ?? '';
                        $type = is_int($v) || is_float($v) ? 'Number' : 'String';
                        echo '<Cell><Data ss:Type="'.$type.'">'.e((string) $v).'</Data></Cell>';
                    }
                    echo '</Row>';
                }
                echo '</Table></Worksheet></Workbook>';
            }, "{$filename}.xls", ['Content-Type' => 'application/vnd.ms-excel']);
        }

        return response()->streamDownload(function () use ($rows, $headers) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, array_map([Str::class, 'headline'], $headers), ';');
            foreach ($rows as $row) {
                fputcsv($out, array_map(fn ($h) => self::cell($row[$h] ?? ''), $headers), ';');
            }
            fclose($out);
        }, "{$filename}.csv", ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** Neutralise l'injection de formules dans les tableurs (=, +, -, @). */
    private static function cell(mixed $v): string
    {
        $s = is_bool($v) ? ($v ? 'Oui' : 'Non') : (string) $v;

        return preg_match('/^[=+\-@]/', $s) && ! is_numeric($s) ? "'".$s : $s;
    }

    private static function flatten(array $row): array
    {
        foreach ($row as $k => $v) {
            if (is_array($v)) {
                $row[$k] = json_encode($v, JSON_UNESCAPED_UNICODE);
            }
        }

        return $row;
    }
}
