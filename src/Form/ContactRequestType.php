<?php

declare(strict_types=1);

namespace App\Form;

use Symfony\Component\Form\AbstractType;
use Symfony\Component\Form\Extension\Core\Type\CheckboxType;
use Symfony\Component\Form\Extension\Core\Type\ChoiceType;
use Symfony\Component\Form\Extension\Core\Type\DateType;
use Symfony\Component\Form\Extension\Core\Type\EmailType;
use Symfony\Component\Form\Extension\Core\Type\SubmitType;
use Symfony\Component\Form\Extension\Core\Type\TextareaType;
use Symfony\Component\Form\Extension\Core\Type\TextType;
use Symfony\Component\Form\FormBuilderInterface;
use Symfony\Component\OptionsResolver\OptionsResolver;
use Symfony\Component\Validator\Constraints\Email;
use Symfony\Component\Validator\Constraints\NotBlank;

/**
 * Plain FormType with no ties to a LumineAdminBundle resource and no
 * data_class — demonstrates the public admin form theme (BKL-256) rendering
 * the common Symfony field types (text, email, choice, textarea, date,
 * checkbox, submit) plus validation error styling.
 */
final class ContactRequestType extends AbstractType
{
    public function buildForm(FormBuilderInterface $builder, array $options): void
    {
        $builder
            ->add('name', TextType::class, [
                'label' => 'contact.field.name',
                'constraints' => [new NotBlank()],
            ])
            ->add('email', EmailType::class, [
                'label' => 'contact.field.email',
                'constraints' => [new NotBlank(), new Email()],
            ])
            ->add('subject', ChoiceType::class, [
                'label' => 'contact.field.subject',
                'placeholder' => 'contact.field.subject_placeholder',
                'choices' => [
                    'contact.subject.general' => 'general',
                    'contact.subject.support' => 'support',
                    'contact.subject.billing' => 'billing',
                ],
                'constraints' => [new NotBlank()],
            ])
            ->add('message', TextareaType::class, [
                'label' => 'contact.field.message',
                'help' => 'contact.field.message_help',
                'constraints' => [new NotBlank()],
            ])
            ->add('preferredDate', DateType::class, [
                'label' => 'contact.field.preferred_date',
                'widget' => 'single_text',
                'required' => false,
            ])
            ->add('urgent', CheckboxType::class, [
                'label' => 'contact.field.urgent',
                'required' => false,
            ])
            ->add('submit', SubmitType::class, [
                'label' => 'contact.submit',
            ])
        ;
    }

    public function configureOptions(OptionsResolver $resolver): void
    {
        $resolver->setDefaults([
            'data_class' => null,
        ]);
    }
}
