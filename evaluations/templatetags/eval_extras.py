from django import template

register = template.Library()


@register.filter
def dict_get(value, key):
    if value is None:
        return None
    return value.get(key)


@register.filter
def form_field(form, name):
    return form[name]
