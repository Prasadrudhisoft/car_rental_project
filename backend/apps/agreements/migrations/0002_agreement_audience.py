from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('agreements', '0001_initial'),
    ]

    operations = [
        migrations.AddField(
            model_name='agreementversion',
            name='audience',
            field=models.CharField(
                choices=[
                    ('customer', 'Customer'),
                    ('vendor', 'Vendor'),
                ],
                default='customer',
                max_length=10,
                help_text='Who must accept this agreement. One version per audience can be active.',
            ),
        ),
        migrations.AlterField(
            model_name='agreementversion',
            name='version_tag',
            field=models.CharField(
                help_text="e.g. 'v1.0', 'v2.1'",
                max_length=20,
            ),
        ),
        migrations.AddConstraint(
            model_name='agreementversion',
            constraint=models.UniqueConstraint(
                fields=('audience', 'version_tag'),
                name='uniq_agreement_audience_tag',
            ),
        ),
    ]