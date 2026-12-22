from collections.abc import Mapping

from django.contrib.auth import get_user_model
from rest_framework import serializers
from .models import Notification

User = get_user_model()


class NotificationSerializer(serializers.ModelSerializer):
    created_by_name = serializers.CharField(source='created_by.full_name', read_only=True, default='')

    class Meta:
        model  = Notification
        fields = ['id', 'title', 'message', 'notification_type', 'link_url',
                  'is_read', 'read_at', 'created_by_name', 'created_at']


class AdminSendNotificationSerializer(serializers.Serializer):
    """
        Input for admin-authored broadcasts.
        target_type:
          'user' -> requires user_ids (list); legacy single user_id still accepted
          'role' -> requires role ('customer'|'vendor'|'admin')
          'all'  -> everyone
        """
    target_type = serializers.ChoiceField(choices=['user', 'role', 'all', 'segment'])
    user_id     = serializers.IntegerField(required=False)          # legacy single recipient
    user_ids    = serializers.ListField(
        child=serializers.IntegerField(min_value=1), required=False,
        allow_empty=False, max_length=1000)
    role        = serializers.ChoiceField(choices=['customer', 'vendor', 'admin'], required=False)
    segment_id  = serializers.IntegerField(required=False)
    title       = serializers.CharField(max_length=200)
    message     = serializers.CharField()
    link_url    = serializers.CharField(max_length=255, required=False, allow_blank=True, default='')

    # The one targeting field that is meaningful for each target_type.
    TARGET_FIELDS = {'user': ('user_ids', 'user_id'), 'role': ('role',), 'segment': ('segment_id',)}

    def to_internal_value(self, data):
        # Drop targeting fields that don't belong to the chosen target_type, and
        # treat blank ones as absent, so e.g. segment_id="" can't fail a broadcast
        # to everyone. A blank *required* field is still rejected in validate().
        if isinstance(data, Mapping):
            target = data.get('target_type')
            wanted = self.TARGET_FIELDS.get(target, ()) if isinstance(target, str) else ()
            targeting = {f for fs in self.TARGET_FIELDS.values() for f in fs}
            blank = ('', None, [])
            if hasattr(data, 'getlist'):          # QueryDict (form posts): keep multi-values
                data = data.copy()
                for k in targeting:
                    if k in data and (k not in wanted or not any(x not in blank for x in data.getlist(k))):
                        data.pop(k)
            else:
                data = {
                    k: v for k, v in data.items()
                    if k not in targeting or (k in wanted and v not in blank)
                }
        return super().to_internal_value(data)

    def validate(self, attrs):
        if attrs['target_type'] == 'user':
            ids = list(attrs.get('user_ids') or [])
            if attrs.get('user_id'):
                ids.append(attrs['user_id'])
            ids = list(dict.fromkeys(ids))          # de-duplicate, keep order
            if not ids:
                raise serializers.ValidationError(
                    {'user_ids': 'Select at least one user when target_type is "user".'})
            attrs['user_ids'] = ids
        if attrs['target_type'] == 'role' and not attrs.get('role'):
            raise serializers.ValidationError({'role': 'Required when target_type is "role".'})
        if attrs['target_type'] == 'segment' and not attrs.get('segment_id'):
            raise serializers.ValidationError({'segment_id': 'Required when target_type is "segment".'})
        return attrs