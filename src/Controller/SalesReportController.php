<?php

declare(strict_types=1);

namespace App\Controller;

use Sensiolabs\LumineAdminBundle\Attribute\AdminAction;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\Response;

final class SalesReportController extends AbstractController
{
    #[AdminAction(
        routePath: '/sales-report',
        routeName: 'app_admin_sales_report',
    )]
    public function salesReport(): Response
    {
        return $this->render('admin/sales_report.html.twig', [
            'title' => 'Sales Report',
            'revenue' => 142_500,
        ]);
    }
}
