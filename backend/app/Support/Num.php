<?php

namespace App\Support;

/** Les agrégats SQL (SUM, AVG...) reviennent en chaînes : on les convertit en nombres. */
class Num
{
    public static function rows(iterable $rows): array
    {
        $out = [];
        foreach ($rows as $row) {
            $row = (array) (is_object($row) && method_exists($row, 'toArray') ? $row->toArray() : $row);
            foreach ($row as $k => $v) {
                if (is_string($v) && is_numeric($v) && ! preg_match('/^0\d/', $v)) {
                    $row[$k] = $v + 0;
                }
            }
            $out[] = $row;
        }

        return $out;
    }
}
