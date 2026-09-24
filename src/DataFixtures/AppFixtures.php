<?php

declare(strict_types=1);

namespace App\DataFixtures;

use App\Entity\Article;
use App\Entity\ArticleStatus;
use App\Entity\Comment;
use App\Entity\Department;
use App\Entity\Employee;
use App\Entity\LeaveRequest;
use App\Entity\LeaveStatus;
use App\Entity\Note;
use App\Entity\Media;
use App\Entity\MediaType;
use App\Entity\Category;
use App\Entity\Order;
use App\Entity\OrderItem;
use App\Entity\OrderStatus;
use App\Entity\Product;
use App\Entity\Quote;
use App\Entity\Setting;
use App\Entity\Tag;
use App\Entity\User;
use Doctrine\Bundle\FixturesBundle\Fixture;
use Doctrine\Persistence\ObjectManager;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;

final class AppFixtures extends Fixture
{
    public function __construct(
        private readonly UserPasswordHasherInterface $hasher,
    ) {}

    public function load(ObjectManager $manager): void
    {
        $admin = new User();
        $admin->setName('Administrateur');
        $admin->setEmail('admin@example.com');
        $admin->setRoles(['ROLE_ADMIN', 'ROLE_SUPER_ADMIN']);
        $admin->setPassword($this->hasher->hashPassword($admin, 'admin'));
        $admin->setIsActive(true);
        $admin->setWebsite('https://example.com');
        $admin->setPhone('+33102030405');
        $admin->setReferralSource('internal');
        $manager->persist($admin);

        // BKL-259: HR-scoped admin, demonstrates field-level permissions
        // (setPermission()) — can see Employee salary/hireDate, unlike a
        // plain ROLE_ADMIN user.
        $hrUser = new User();
        $hrUser->setName('RH Manager');
        $hrUser->setEmail('hr@example.com');
        $hrUser->setRoles(['ROLE_ADMIN', 'ROLE_HR']);
        $hrUser->setPassword($this->hasher->hashPassword($hrUser, 'hr'));
        $hrUser->setIsActive(true);
        $hrUser->setWebsite(null);
        $hrUser->setPhone(null);
        $hrUser->setReferralSource('internal');
        $manager->persist($hrUser);

        $users = [
            ['Alice Dupont', 'alice@example.com', true, 'https://alice-dupont.example.com', '+33612345678', 'organic_search'],
            ['Bob Martin', 'bob@example.com', true, null, '01 23 45 67 89', 'referral'],
            ['Carol Smith', 'carol@example.com', false, 'https://carolsmith.example.com', null, null],
        ];
        foreach ($users as [$name, $email, $active, $website, $phone, $referralSource]) {
            $user = new User();
            $user->setName($name);
            $user->setEmail($email);
            $user->setRoles(['ROLE_USER']);
            $user->setPassword($this->hasher->hashPassword($user, 'password'));
            $user->setIsActive($active);
            $user->setWebsite($website);
            $user->setPhone($phone);
            $user->setReferralSource($referralSource);
            $manager->persist($user);
        }

        $categories = [];
        foreach (['Informatique', 'Périphériques', 'Audio', 'Stockage', 'Mobilité'] as $name) {
            $cat = new Category();
            $cat->setName($name);
            $manager->persist($cat);
            $categories[$name] = $cat;
        }

        $tags = [];
        $tagPosition = 1;
        foreach (['Nouveau', 'Promo', 'Pro', 'Gaming', 'Bureautique'] as $name) {
            $tag = new Tag();
            $tag->setName($name);
            $tag->setPosition($tagPosition++);
            $manager->persist($tag);
            $tags[$name] = $tag;
        }

        $products = [
            ['Laptop Pro 15"', '1299.99', 'Ultrabook haute performance, i7, 16 Go RAM', true, 'Informatique', ['Pro', 'Gaming']],
            ['Souris ergonomique', '49.90', 'Souris sans fil verticale, anti-douleur', true, 'Périphériques', ['Pro', 'Bureautique']],
            ['Clavier mécanique', '129.00', 'Switches Cherry MX Red, rétroéclairage RGB', true, 'Périphériques', ['Gaming', 'Nouveau']],
            ['Moniteur 27" 4K', '449.00', 'Dalle IPS, 144 Hz, HDR400', false, 'Périphériques', ['Pro']],
            ['Webcam HD 1080p', '79.99', 'Autofocus, micro intégré, USB-C', true, null, ['Nouveau', 'Promo']],
            ['Hub USB-C 7 ports', '34.50', 'HDMI 4K, USB 3.0 x3, SD, microSD', true, 'Informatique', ['Bureautique']],
            ['Casque audio', '189.00', 'Réduction de bruit active, 30h autonomie', true, 'Audio', []],
            ['Écran portable 15,6"', '199.00', 'Second écran Full HD USB-C, 730 g', true, 'Mobilité', ['Nouveau', 'Pro']],
            ['SSD NVMe 2 To', '159.90', 'PCIe Gen4, 7000 Mo/s en lecture', true, 'Stockage', ['Pro']],
            ['Disque dur externe 4 To', '109.00', 'USB 3.2, sauvegarde automatique incluse', true, 'Stockage', ['Bureautique']],
            ['Clé USB 256 Go', '29.90', 'USB-C / USB-A double connecteur', true, 'Stockage', ['Promo']],
            ['Station d\'accueil Thunderbolt', '249.00', '2x DisplayPort, Ethernet 2.5G, charge 96 W', true, 'Informatique', ['Pro']],
            ['Tapis de souris XXL', '24.90', 'Surface tissu 900x400 mm, base antidérapante', true, 'Périphériques', ['Gaming']],
            ['Enceinte Bluetooth', '89.00', 'Étanche IPX7, 20h d\'autonomie', true, 'Audio', ['Nouveau']],
            ['Micro USB cardioïde', '119.00', 'Idéal streaming et podcast, filtre anti-pop', true, 'Audio', ['Pro']],
            ['Barre de son PC', '69.90', 'Stéréo 2.0, connexion jack et Bluetooth', false, 'Audio', ['Promo']],
            ['Chargeur GaN 100 W', '59.90', '3 ports USB-C + 1 USB-A, format compact', true, 'Mobilité', ['Nouveau']],
            ['Batterie externe 20 000 mAh', '45.00', 'Charge rapide PD 65 W, écran LED', true, 'Mobilité', ['Bureautique']],
            ['Support laptop aluminium', '39.90', 'Hauteur réglable, ventilation passive', true, 'Périphériques', ['Bureautique']],
            ['Switch réseau 8 ports', '49.00', 'Gigabit, boîtier métal, plug and play', true, 'Informatique', []],
            ['Routeur Wi-Fi 6', '129.90', 'Double bande AX3000, 4 antennes', true, 'Informatique', ['Nouveau']],
            ['Casque gaming 7.1', '99.90', 'Son surround, micro rétractable, RGB', true, 'Audio', ['Gaming', 'Promo']],
            ['Manette sans fil', '54.90', 'Compatible PC et mobile, gâchettes réglables', false, 'Périphériques', ['Gaming']],
            ['Lampe de bureau LED', '34.90', 'Température de couleur réglable, port USB', true, 'Périphériques', ['Bureautique']],
        ];
        foreach ($products as [$name, $price, $description, $inStock, $category, $productTags]) {
            $product = new Product();
            $product->setName($name);
            $product->setPrice($price);
            $product->setDescription($description);
            $product->setInStock($inStock);
            if ($category !== null) {
                $product->setCategory($categories[$category]);
            }
            foreach ($productTags as $tagName) {
                $product->addTag($tags[$tagName]);
            }
            if ($name === 'Webcam HD 1080p') {
                $product->applyDiscount(20);
            } elseif ($name === 'Casque audio') {
                $product->applyDiscount(15);
            } elseif ($name === 'Clé USB 256 Go') {
                $product->applyDiscount(10);
            } elseif ($name === 'Casque gaming 7.1') {
                $product->applyDiscount(25);
            }
            $manager->persist($product);
        }

        $articles = [
            // --- Published articles spread across the last 12 rolling months ---
            [
                'title' => 'Lancement de notre nouveau catalogue',
                'slug' => 'lancement-nouveau-catalogue',
                'content' => 'Découvrez notre sélection de produits high-tech pour cette année.',
                'status' => ArticleStatus::Published,
                'priority' => 'high',
                'featured' => true,
                'viewCount' => 1_452,
                'publishedAt' => self::monthsAgo(12, 5),
                'keywords' => ['catalogue', 'high-tech'],
                'takeaways' => ['Nouveaux laptops professionnels'],
                'distributionChannels' => ['web', 'newsletter'],
                'relatedTopics' => ['produits', 'nouveautes'],
            ],
            [
                'title' => 'Tendances tech du moment',
                'slug' => 'tendances-tech-du-moment',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'medium',
                'featured' => false,
                'viewCount' => 540,
                'publishedAt' => self::monthsAgo(12, 22),
                'keywords' => ['tech', 'tendances'],
                'takeaways' => [],
                'distributionChannels' => ['web'],
                'relatedTopics' => ['actualite', 'innovation'],
            ],
            [
                'title' => 'Bien équiper son bureau',
                'slug' => 'bien-equiper-son-bureau',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'medium',
                'featured' => false,
                'viewCount' => 310,
                'publishedAt' => self::monthsAgo(11, 12),
                'keywords' => ['rentree', 'bureau'],
                'takeaways' => [],
                'distributionChannels' => ['web'],
                'relatedTopics' => ['ergonomie', 'amenagement'],
            ],
            [
                'title' => 'Guide d\'achat : choisir son casque audio',
                'slug' => 'guide-achat-casque-audio',
                'content' => 'Entre réduction de bruit active, qualité sonore et autonomie, notre guide vous aide à trouver le casque audio idéal selon votre usage quotidien.',
                'status' => ArticleStatus::Published,
                'priority' => 'medium',
                'featured' => false,
                'viewCount' => 873,
                'publishedAt' => self::monthsAgo(11, 28),
                'keywords' => ['audio', 'casque', 'guide'],
                'takeaways' => ['Comparer autonomie et réduction de bruit'],
                'distributionChannels' => ['web'],
                'relatedTopics' => ['comparatif', 'conseils-achat'],
            ],
            [
                'title' => 'Nouveautés : laptops et moniteurs',
                'slug' => 'nouveautes-laptops-moniteurs',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'high',
                'featured' => false,
                'viewCount' => 720,
                'publishedAt' => self::monthsAgo(10, 10),
                'keywords' => ['laptops', 'moniteurs'],
                'takeaways' => [],
                'distributionChannels' => ['web', 'newsletter'],
                'relatedTopics' => ['produits', 'informatique'],
            ],
            [
                'title' => 'Comparatif souris gaming',
                'slug' => 'comparatif-souris-gaming',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'medium',
                'featured' => false,
                'viewCount' => 430,
                'publishedAt' => self::monthsAgo(10, 25),
                'keywords' => ['gaming', 'souris'],
                'takeaways' => [],
                'distributionChannels' => ['web'],
                'relatedTopics' => ['comparatif', 'gaming'],
            ],
            [
                'title' => 'Top 5 des claviers mécaniques',
                'slug' => 'top-claviers-mecaniques',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'medium',
                'featured' => false,
                'viewCount' => 650,
                'publishedAt' => self::monthsAgo(9, 8),
                'keywords' => ['claviers', 'gaming'],
                'takeaways' => [],
                'distributionChannels' => ['web'],
                'relatedTopics' => ['comparatif', 'peripheriques'],
            ],
            [
                'title' => 'Dossier : travailler à distance efficacement',
                'slug' => 'teletravail-efficace',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'high',
                'featured' => true,
                'viewCount' => 1_100,
                'publishedAt' => self::monthsAgo(9, 20),
                'keywords' => ['teletravail', 'productivite'],
                'takeaways' => [],
                'distributionChannels' => ['web', 'newsletter'],
                'relatedTopics' => ['teletravail', 'productivite'],
            ],
            [
                'title' => 'Ventes flash : nos meilleures offres',
                'slug' => 'ventes-flash-meilleures-offres',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'high',
                'featured' => true,
                'viewCount' => 2_500,
                'publishedAt' => self::monthsAgo(8, 28),
                'keywords' => ['promo', 'ventes-flash'],
                'takeaways' => [],
                'distributionChannels' => ['web', 'newsletter', 'social'],
                'relatedTopics' => ['promotions', 'offres'],
            ],
            [
                'title' => 'Webcams pour visioconférence : comparatif',
                'slug' => 'comparatif-webcams-visio',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'medium',
                'featured' => false,
                'viewCount' => 370,
                'publishedAt' => self::monthsAgo(8, 14),
                'keywords' => ['webcam', 'visio'],
                'takeaways' => [],
                'distributionChannels' => ['web'],
                'relatedTopics' => ['comparatif', 'visioconference'],
            ],
            [
                'title' => 'Idées cadeaux high-tech',
                'slug' => 'idees-cadeaux-high-tech',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'high',
                'featured' => true,
                'viewCount' => 1_850,
                'publishedAt' => self::monthsAgo(7, 5),
                'keywords' => ['cadeaux', 'high-tech'],
                'takeaways' => [],
                'distributionChannels' => ['web', 'newsletter', 'social'],
                'relatedTopics' => ['cadeaux', 'saisonnier'],
            ],
            [
                'title' => 'Bilan tech : les innovations qui ont marqué l\'année',
                'slug' => 'bilan-tech-annee',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'medium',
                'featured' => false,
                'viewCount' => 920,
                'publishedAt' => self::monthsAgo(7, 22),
                'keywords' => ['bilan', 'innovations'],
                'takeaways' => [],
                'distributionChannels' => ['web'],
                'relatedTopics' => ['bilan-annuel', 'innovation'],
            ],
            [
                'title' => 'Nouveauté : Hub USB-C 10 ports disponible',
                'slug' => 'nouveaute-hub-usb-c-10-ports',
                'content' => 'Notre nouveau hub USB-C 10 ports arrive en stock. Compatible Thunderbolt 4.',
                'status' => ArticleStatus::Published,
                'priority' => 'medium',
                'featured' => true,
                'viewCount' => 619,
                'publishedAt' => self::monthsAgo(6, 10),
                'keywords' => ['USB-C', 'hub', 'Thunderbolt'],
                'takeaways' => ['Compatibilité Thunderbolt 4'],
                'distributionChannels' => ['web', 'social'],
                'relatedTopics' => ['produits', 'connectique'],
                'codeSnippet' => "navigator.usb.requestDevice({ filters: [] })\n  .then(device => console.log('Connected:', device.productName))\n  .catch(err => console.error('No device selected', err));",
            ],
            [
                'title' => 'Tendances CES : ce qu\'il faut retenir',
                'slug' => 'tendances-ces',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'high',
                'featured' => false,
                'viewCount' => 1_200,
                'publishedAt' => self::monthsAgo(6, 25),
                'keywords' => ['CES', 'salon', 'tech'],
                'takeaways' => [],
                'distributionChannels' => ['web', 'newsletter'],
                'relatedTopics' => ['salon', 'innovation'],
            ],
            [
                'title' => 'Cadeaux tech à offrir en duo',
                'slug' => 'cadeaux-tech-duo',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'medium',
                'featured' => false,
                'viewCount' => 480,
                'publishedAt' => self::monthsAgo(5, 10),
                'keywords' => ['cadeaux', 'duo'],
                'takeaways' => [],
                'distributionChannels' => ['web', 'social'],
                'relatedTopics' => ['cadeaux', 'saisonnier'],
            ],
            [
                'title' => 'Moniteurs ultrawide : top 3 du moment',
                'slug' => 'top-moniteurs-ultrawide',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'medium',
                'featured' => false,
                'viewCount' => 390,
                'publishedAt' => self::monthsAgo(5, 24),
                'keywords' => ['moniteurs', 'ultrawide'],
                'takeaways' => [],
                'distributionChannels' => ['web'],
                'relatedTopics' => ['comparatif', 'informatique'],
            ],
            [
                'title' => 'Nouvelle gamme gaming disponible',
                'slug' => 'nouvelle-gamme-gaming',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'high',
                'featured' => false,
                'viewCount' => 810,
                'publishedAt' => self::monthsAgo(4, 15),
                'keywords' => ['gaming', 'nouveautes'],
                'takeaways' => [],
                'distributionChannels' => ['web', 'newsletter'],
                'relatedTopics' => ['produits', 'gaming'],
            ],
            [
                'title' => 'Tutoriel : optimiser son setup home-office',
                'slug' => 'optimiser-home-office',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'medium',
                'featured' => false,
                'viewCount' => 560,
                'publishedAt' => self::monthsAgo(3, 8),
                'keywords' => ['home-office', 'setup'],
                'takeaways' => [],
                'distributionChannels' => ['web'],
                'relatedTopics' => ['teletravail', 'tutoriel'],
                'codeSnippet' => "{\n  \"desk_height_cm\": 75,\n  \"monitor_distance_cm\": 60,\n  \"chair_lumbar_support\": true\n}",
            ],
            [
                'title' => 'Tests audio : nos meilleurs picks du moment',
                'slug' => 'tests-audio-picks-du-moment',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'medium',
                'featured' => false,
                'viewCount' => 290,
                'publishedAt' => self::monthsAgo(3, 22),
                'keywords' => ['audio', 'tests'],
                'takeaways' => [],
                'distributionChannels' => ['web'],
                'relatedTopics' => ['comparatif', 'audio'],
            ],
            [
                'title' => 'Guide : choisir son hub USB-C',
                'slug' => 'guide-choisir-hub-usbc',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'medium',
                'featured' => false,
                'viewCount' => 340,
                'publishedAt' => self::monthsAgo(2, 12),
                'keywords' => ['USB-C', 'hub', 'guide'],
                'takeaways' => [],
                'distributionChannels' => ['web'],
                'relatedTopics' => ['conseils-achat', 'connectique'],
            ],
            [
                'title' => 'Récap tech : les sorties du semestre',
                'slug' => 'recap-tech-semestre',
                'content' => null,
                'status' => ArticleStatus::Published,
                'priority' => 'high',
                'featured' => false,
                'viewCount' => 670,
                'publishedAt' => self::monthsAgo(1, 15),
                'keywords' => ['recap', 'sorties'],
                'takeaways' => [],
                'distributionChannels' => ['web', 'newsletter'],
                'relatedTopics' => ['bilan-annuel', 'actualite'],
            ],
            // --- Draft articles (for PieChart diversity) ---
            [
                'title' => 'Conseils ergonomie au bureau',
                'slug' => 'conseils-ergonomie-bureau',
                'content' => null,
                'status' => ArticleStatus::Draft,
                'priority' => 'low',
                'featured' => false,
                'viewCount' => 0,
                'publishedAt' => null,
                'keywords' => ['ergonomie', 'bureau', 'sante'],
                'takeaways' => ['Positionner écran et clavier'],
                'distributionChannels' => ['web'],
                'relatedTopics' => ['ergonomie', 'sante-travail'],
            ],
            [
                'title' => 'Dossier : IA générative et productivité',
                'slug' => 'ia-generative-productivite',
                'content' => null,
                'status' => ArticleStatus::Draft,
                'priority' => 'medium',
                'featured' => false,
                'viewCount' => 0,
                'publishedAt' => null,
                'keywords' => ['ia', 'productivite'],
                'takeaways' => [],
                'distributionChannels' => ['web'],
                'relatedTopics' => ['intelligence-artificielle', 'productivite'],
            ],
            // --- Archived articles (for PieChart diversity) ---
            [
                'title' => 'Promo : -20% sur les périphériques',
                'slug' => 'promo-20-percent-peripheriques',
                'content' => 'Pendant un mois, profitez de 20% de réduction sur toute notre gamme de périphériques.',
                'status' => ArticleStatus::Archived,
                'priority' => 'high',
                'featured' => false,
                'viewCount' => 2_301,
                'publishedAt' => self::monthsAgo(15, 1),
                'keywords' => ['promo', 'peripheriques'],
                'takeaways' => ['Offre limitée au mois d\'avril'],
                'distributionChannels' => ['web', 'newsletter', 'social'],
                'relatedTopics' => ['promotions', 'peripheriques'],
            ],
        ];

        $firstArticle = null;
        foreach ($articles as $data) {
            $article = new Article();
            $article->setTitle($data['title']);
            $article->setSlug($data['slug'] ?? null);
            $article->setContent($data['content']);
            $article->setStatus($data['status']);
            $article->setPriority($data['priority']);
            $article->setFeatured($data['featured']);
            $article->setViewCount($data['viewCount']);
            $article->setPublishedAt($data['publishedAt']);
            $article->setKeywords($data['keywords']);
            $article->setTakeaways($data['takeaways']);
            $article->setDistributionChannels($data['distributionChannels']);
            $article->setRelatedTopics($data['relatedTopics']);
            $article->setCodeSnippet($data['codeSnippet'] ?? null);
            $manager->persist($article);
            $firstArticle ??= $article;
        }

        $deletedArticle = new Article();
        $deletedArticle->setTitle('Article supprime (demo soft delete)');
        $deletedArticle->setSlug('article-supprime-demo');
        $deletedArticle->setContent(null);
        $deletedArticle->setStatus(ArticleStatus::Archived);
        $deletedArticle->setPriority('low');
        $deletedArticle->setFeatured(false);
        $deletedArticle->setViewCount(0);
        $deletedArticle->setPublishedAt(self::monthsAgo(17, 15));
        $deletedArticle->setKeywords(['demo', 'soft-delete']);
        $deletedArticle->setTakeaways([]);
        $deletedArticle->setDistributionChannels([]);
        $deletedArticle->setRelatedTopics([]);
        $deletedArticle->setCodeSnippet(null);
        $deletedArticle->setDeletedAt(self::monthsAgo(16, 1));
        $manager->persist($deletedArticle);

        $note1 = new Note();
        $note1->setTitle('Note de réunion');
        $note1->setContent('Points abordés lors de la réunion d\'équipe du lundi. Revue des sprints en cours et priorités de la semaine.');
        $manager->persist($note1);

        $note2 = new Note();
        $note2->setTitle('Note de suivi');
        $note2->setContent('Suivi des actions décidées lors de la dernière réunion. Vérifier l\'avancement des tickets ouverts.');
        $manager->persist($note2);

        $deletedNote = new Note();
        $deletedNote->setTitle('Note supprimée (demo BKL-060)');
        $deletedNote->setContent('Cette note démontre le fallback deletedAt sans SoftDeletableInterface.');
        $deletedNote->setDeletedAt(new \DateTimeImmutable('-2 days'));
        $manager->persist($deletedNote);

        foreach ([
            ['Alice', 'Super article, très instructif !'],
            ['Bob', 'Je recommande vivement cette lecture.'],
            ['Carol', 'Merci pour ce contenu de qualité.'],
        ] as [$author, $content]) {
            $comment = new Comment();
            $comment->setAuthor($author);
            $comment->setContent($content);
            $comment->setArticle($firstArticle);
            $manager->persist($comment);
        }

        $medias = [
            ['Logo entreprise',     MediaType::Image,    'logo.png',       'image/png',        45_000],
            ['Brochure produits',   MediaType::Document, null,              null,              null],
            ['Tutoriel vidéo',      MediaType::Video,    null,              null,              null],
            ['Photo produit 1',     MediaType::Image,    'prod1.jpg',       'image/jpeg',     128_000],
            ['Photo produit 2',     MediaType::Image,    'prod2.webp',      'image/webp',      96_000],
            ['Fiche technique PDF', MediaType::Document, null,              null,              null],
            ['Bannière site',       MediaType::Image,    'banner.jpg',      'image/jpeg',     320_000],
            ['Conditions générales',MediaType::Document, null,              null,              null],
            ['Démonstration produit',MediaType::Video,   null,              null,              null],
            ['Avatar utilisateur',  MediaType::Image,    'avatar.png',      'image/png',       22_000],
        ];

        foreach ($medias as [$name, $type, $filePath, $mimeType, $fileSize]) {
            $media = new Media();
            $media->setName($name);
            $media->setType($type);
            $media->setFilePath($filePath);
            $media->setMimeType($mimeType);
            $media->setFileSize($fileSize);
            $manager->persist($media);
        }

        $settings = new Setting();
        $settings->setBrandColor('#3b82f6');
        $settings->setItemsPerPage(20);
        $settings->setMetadata([
            'support_email' => 'support@example.com',
            'stock_alert_threshold' => 5,
            'default_locale' => 'fr',
        ]);
        $settings->setCountry('FR');
        $settings->setCurrency('EUR');
        $settings->setLanguage('fr');
        $settings->setLocale('fr_FR');
        $settings->setTimezone('Europe/Paris');
        $manager->persist($settings);

        $manager->flush();

        // Collect users (excluding admin) and products for orders
        $orderCustomers = [];
        foreach ($users as [$name, $email]) {
            $orderCustomers[] = $manager->getRepository(User::class)->findOneBy(['email' => $email]);
        }
        $orderCustomers[] = $admin;

        $allProducts = $manager->getRepository(Product::class)->findAll();

        // [days ago, status, product indices] — spread over the last 8 rolling
        // months, statuses consistent with age (old = delivered, fresh = pending)
        $orderData = [
            [240, OrderStatus::Delivered, [0, 1]],
            [225, OrderStatus::Delivered, [2, 3, 4]],
            [210, OrderStatus::Delivered, [7, 8]],
            [195, OrderStatus::Delivered, [1, 5, 12]],
            [180, OrderStatus::Delivered, [9, 16]],
            [165, OrderStatus::Cancelled, [3]],
            [150, OrderStatus::Delivered, [10, 11, 2]],
            [135, OrderStatus::Delivered, [13, 20]],
            [120, OrderStatus::Delivered, [0, 14, 21]],
            [105, OrderStatus::Cancelled, [6, 17]],
            [90,  OrderStatus::Delivered, [8, 18]],
            [75,  OrderStatus::Delivered, [19, 22, 4]],
            [60,  OrderStatus::Shipped,   [5, 23]],
            [45,  OrderStatus::Delivered, [15, 7]],
            [35,  OrderStatus::Shipped,   [11, 0, 6]],
            [28,  OrderStatus::Shipped,   [21, 9]],
            [21,  OrderStatus::Confirmed, [2, 13]],
            [14,  OrderStatus::Confirmed, [16, 10, 3]],
            [10,  OrderStatus::Confirmed, [23]],
            [7,   OrderStatus::Pending,   [1, 20]],
            [4,   OrderStatus::Pending,   [12, 8, 17]],
            [2,   OrderStatus::Pending,   [14, 6]],
            [1,   OrderStatus::Pending,   [22]],
        ];

        foreach ($orderData as $i => [$daysAgo, $status, $productIndices]) {
            $customer = $orderCustomers[$i % count($orderCustomers)];

            $order = new Order();
            $order->setCustomer($customer);
            $order->setStatus($status);
            $order->setCreatedAt(self::daysFromToday(-$daysAgo));
            $manager->persist($order);

            foreach ($productIndices as $j => $productIndex) {
                $product = $allProducts[$productIndex % count($allProducts)];
                $quantity = ($j % 3) + 1;

                $item = new OrderItem();
                $item->setOrder($order);
                $item->setProduct($product);
                $item->setQuantity($quantity);
                $item->setUnitPrice($product->getPrice());
                $manager->persist($item);
            }
        }

        $deletedOrder = new Order();
        $deletedOrder->setCustomer($orderCustomers[0]);
        $deletedOrder->setStatus(OrderStatus::Cancelled);
        $deletedOrder->setCreatedAt(self::daysFromToday(-185));
        $deletedOrder->setDeletedAt(new \DateTimeImmutable('-3 days'));
        $manager->persist($deletedOrder);

        $deletedItem = new OrderItem();
        $deletedItem->setOrder($deletedOrder);
        $deletedItem->setProduct($allProducts[0]);
        $deletedItem->setQuantity(1);
        $deletedItem->setUnitPrice($allProducts[0]->getPrice());
        $manager->persist($deletedItem);

        $manager->flush();

        // --- HR Demo ---
        $departments = [];
        $deptData = [
            ['Engineering',   'ENG',  'Software and infrastructure engineering team'],
            ['Product',       'PRD',  'Product management and design'],
            ['Marketing',     'MKT',  'Marketing and communications'],
            ['Sales',         'SAL',  'Sales and business development'],
            ['Finance',       'FIN',  'Finance, accounting and payroll'],
            ['HR',            'HRD',  'Human resources and talent acquisition'],
            ['Legal',         'LEG',  'Legal, compliance and contracts'],
            ['Operations',    'OPS',  'IT operations, facilities and logistics'],
        ];
        foreach ($deptData as [$name, $code, $desc]) {
            $dept = new Department();
            $dept->setName($name)->setCode($code)->setDescription($desc);
            $manager->persist($dept);
            $departments[$code] = $dept;
        }

        $employees = [];
        // Hire dates: relative strings so the "recent hires" widget always
        // shows fresh entries; deep seniority stays realistic either way.
        // Workday start times are staggered between 08:00 and 10:00, the way a
        // real HR roster spreads arrivals across the morning.
        $employeeData = [
            ['Sophie',   'Lambert',   'sophie.lambert@example.com',   '-7 years -4 months',  '72000.00', true,  'ENG', '09:00'],
            ['Thomas',   'Renard',    'thomas.renard@example.com',    '-6 years -1 month',   '68000.00', true,  'ENG', '09:30'],
            ['Camille',  'Moreau',    'camille.moreau@example.com',   '-20 months',          '65000.00', true,  'PRD', '10:00'],
            ['Nicolas',  'Blanc',     'nicolas.blanc@example.com',    '-7 years -8 months',  '80000.00', true,  'PRD', '08:45'],
            ['Julie',    'Fontaine',  'julie.fontaine@example.com',   '-14 months',          '58000.00', true,  'MKT', '09:15'],
            ['Antoine',  'Girard',    'antoine.girard@example.com',   '-9 years',            '75000.00', false, 'MKT', '09:00'],
            ['Laura',    'Petit',     'laura.petit@example.com',      '-4 months',           '55000.00', true,  'SAL', '08:30'],
            ['Marc',     'Dubois',    'marc.dubois@example.com',      '-10 years -2 months', '90000.00', true,  'SAL', '08:00'],
            ['Elise',    'Chevalier', 'elise.chevalier@example.com',  '-5 years -11 months', '62000.00', true,  'FIN', '09:45'],
            ['Pierre',   'Leclerc',   'pierre.leclerc@example.com',   '-6 years -7 months',  '70000.00', false, 'FIN', '09:00'],
            ['Manon',    'Bernard',   'manon.bernard@example.com',    '-5 years -3 months',  '60000.00', true,  'HRD', '08:30'],
            ['Romain',   'Garnier',   'romain.garnier@example.com',   '-10 months',          '64000.00', true,  'HRD', '10:00'],
            ['Alice',    'Rousseau',  'alice.rousseau@example.com',   '-8 years -5 months',  '78000.00', true,  'LEG', '09:30'],
            ['Kevin',    'Dupont',    'kevin.dupont@example.com',     '-6 weeks',            '53000.00', true,  'OPS', '08:15'],
            ['Emma',     'Lefebvre',  'emma.lefebvre@example.com',    '-8 years -9 months',  '66000.00', true,  'OPS', '09:00'],
        ];
        foreach ($employeeData as [$fn, $ln, $email, $hire, $salary, $active, $deptCode, $workdayStart]) {
            $emp = new Employee();
            $emp->setFirstName($fn)
                ->setLastName($ln)
                ->setEmail($email)
                ->setHireDate(new \DateTimeImmutable($hire))
                ->setSalary($salary)
                ->setIsActive($active)
                ->setDepartment($departments[$deptCode])
                ->setWorkdayStartTime(new \DateTimeImmutable('1970-01-01 ' . $workdayStart . ':00'));
            $manager->persist($emp);
            $employees[] = $emp;
        }

        // [employee idx, start offset in days from today, duration in days, reason, status]
        // Past leaves are settled (approved/rejected), upcoming ones are pending.
        $leaveData = [
            [0,  -182, 4,  'Vacances en famille',                   LeaveStatus::Approved],
            [1,  -139, 4,  'Congé maladie',                         LeaveStatus::Approved],
            [2,  +3,   4,  'Formation professionnelle',             LeaveStatus::Pending],
            [3,  +9,   2,  'Événement familial',                    LeaveStatus::Pending],
            [4,  -195, 11, 'Congés annuels',                        LeaveStatus::Approved],
            [5,  -153, 4,  'Congé sans solde',                      LeaveStatus::Rejected],
            [6,  +15,  4,  'Voyage à l\'étranger',                  LeaveStatus::Pending],
            [7,  -168, 4,  'Récupération heures supplémentaires',   LeaveStatus::Approved],
            [8,  -105, 4,  'Congé maternité partiel',               LeaveStatus::Approved],
            [9,  -132, 4,  'Accident de travail',                   LeaveStatus::Rejected],
            [10, +32,  4,  'Congé annuel',                          LeaveStatus::Pending],
            [11, -161, 4,  'Déménagement',                          LeaveStatus::Approved],
        ];
        foreach ($leaveData as [$empIdx, $startOffset, $duration, $reason, $status]) {
            $lr = new LeaveRequest();
            $lr->setEmployee($employees[$empIdx])
               ->setStartDate(self::daysFromToday($startOffset))
               ->setEndDate(self::daysFromToday($startOffset + $duration))
               ->setReason($reason)
               ->setStatus($status);
            $manager->persist($lr);
        }

        $salaryQuote = new Quote();
        $salaryQuote->setBillingType('salary')
            ->setMonthlySalary('3000.00')
            ->setDaysRequested(10)
            ->setTaxRate(20.0)
            ->setAmount('1500.00')
            ->setTotalAmount('1800.00');
        $manager->persist($salaryQuote);

        $hourlyQuote = new Quote();
        $hourlyQuote->setBillingType('hourly')
            ->setDailyRate('500.00')
            ->setDaysRequested(5)
            ->setTaxRate(20.0)
            ->setAmount('2500.00')
            ->setTotalAmount('3000.00');
        $manager->persist($hourlyQuote);

        $manager->flush();
    }

    /**
     * Day $day of the month $months months before now.
     *
     * All demo dates are relative to "today" so that dashboards (12-month
     * charts, "recent" widgets, date filters) stay populated no matter when
     * the fixtures are loaded. Anchored on the first day of the current month
     * to avoid end-of-month overflow when subtracting months.
     */
    private static function monthsAgo(int $months, int $day): \DateTimeImmutable
    {
        return (new \DateTimeImmutable('first day of this month'))
            ->modify(sprintf('-%d months +%d days', $months, $day - 1));
    }

    /**
     * Today shifted by $offset days (negative = past, positive = future).
     */
    private static function daysFromToday(int $offset): \DateTimeImmutable
    {
        return (new \DateTimeImmutable('today'))->modify(sprintf('%+d days', $offset));
    }
}
