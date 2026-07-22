<?php

declare(strict_types=1);

namespace App\Weather;

enum WeatherCondition: string
{
    case Sunny = 'Sunny';
    case Cloudy = 'Cloudy';
    case Rainy = 'Rainy';
    case Stormy = 'Stormy';
    case Snowy = 'Snowy';
}
