from django.db import migrations

WELCOME_LINK = '/book/select-car'


def remove_welcome_nudge(apps, schema_editor):
    """
    Switches off the sign-up "Welcome" notification (it linked to a page that
    bounces to Home) and deletes the copies already sent. Nothing else is touched.
    """
    TargetingRule = apps.get_model('personalization', 'TargetingRule')
    Notification = apps.get_model('notifications', 'Notification')

    rules = TargetingRule.objects.filter(
        trigger_type='event', event_name='signup', action_type='notification')
    for rule in rules:
        config = rule.action_config or {}
        if config.get('link_url') != WELCOME_LINK:
            continue
        rule.is_active = False
        rule.save(update_fields=['is_active'])
        # the title is a template, e.g. "Welcome to RudhiDrive, {{first_name}}!"
        prefix = config.get('title', '').split('{{')[0]
        if prefix.strip():
            Notification.objects.filter(
                link_url=WELCOME_LINK, title__startswith=prefix).delete()


class Migration(migrations.Migration):
    dependencies = [
        ('personalization', '0002_seed_starter_rules'),
        ('notifications', '0002_perf_indexes'),
    ]
    operations = [migrations.RunPython(remove_welcome_nudge, migrations.RunPython.noop)]
