"""A phone number validator for Django and Django REST Framework.

Django is not a dependency of this package, so import this module only in a
project that has it.
"""

from __future__ import annotations

from django.core.exceptions import ValidationError
from django.utils.translation import gettext_lazy as _

from . import is_valid

__all__ = ["validate_phone"]


def validate_phone(value: object) -> None:
    """Raise ``ValidationError`` unless the value is a valid mobile number.

    Accepts every way of writing a number that :func:`bd_phone.is_valid` does,
    but not text with letters in it, such as ``"call 01712345678"``.
    """
    has_letters = isinstance(value, str) and any(char.isalpha() for char in value)
    if has_letters or not is_valid(value):
        raise ValidationError(_("Enter a valid Bangladeshi mobile number."), code="invalid_phone")
