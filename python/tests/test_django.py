import subprocess
import sys

import django
import pytest
from django.conf import settings

settings.configure(
    INSTALLED_APPS=[],
    DATABASES={"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}},
)
django.setup()

from bd_phone import to_e164  # noqa: E402
from bd_phone.django import validate_phone  # noqa: E402
from django import forms  # noqa: E402
from django.core.exceptions import ValidationError  # noqa: E402
from django.db import connection, models  # noqa: E402
from django.db.migrations.writer import MigrationWriter  # noqa: E402
from rest_framework import serializers  # noqa: E402
from rest_framework.validators import UniqueValidator  # noqa: E402

GOOD = ["01712345678", "+880 1712-345678", "8801712345678", "(017) 12.345.678", "০১৭১২৩৪৫৬৭৮", 1712345678]
BAD = ["01212345678", "0171234567", "", "hello", "call 01712345678", "01712345678x", "ফোন ০১৭১২৩৪৫৬৭৮", None, True]


class Customer(models.Model):
    phone = models.CharField(max_length=20, unique=True, validators=[validate_phone])
    other = models.CharField(max_length=20, blank=True, validators=[validate_phone])

    class Meta:
        app_label = "shop"


class CustomerForm(forms.ModelForm):
    class Meta:
        model = Customer
        fields = ["phone", "other"]

    # The README recipe: one stored form, so unique=True works.
    def clean_phone(self):
        return to_e164(self.cleaned_data["phone"])


# The README recipe for REST Framework.
class PhoneField(serializers.CharField):
    def to_internal_value(self, data):
        value = super().to_internal_value(data)
        validate_phone(value)
        return to_e164(value)


class CustomerSerializer(serializers.ModelSerializer):
    phone = PhoneField(validators=[UniqueValidator(Customer.objects.all())])

    class Meta:
        model = Customer
        fields = ["phone", "other"]


@pytest.fixture(scope="module", autouse=True)
def table():
    with connection.schema_editor() as editor:
        editor.create_model(Customer)


@pytest.mark.parametrize("value", GOOD)
def test_accepts(value):
    validate_phone(value)


@pytest.mark.parametrize("value", BAD)
def test_rejects(value):
    with pytest.raises(ValidationError) as error:
        validate_phone(value)
    assert error.value.code == "invalid_phone"


def test_model_field():
    Customer(phone="+880 1712-345678").full_clean()  # the empty "other" is allowed
    with pytest.raises(ValidationError) as error:
        Customer(phone="01212345678").full_clean()
    assert error.value.message_dict == {"phone": ["Enter a valid Bangladeshi mobile number."]}


def test_form_stores_one_form_of_the_number():
    form = CustomerForm({"phone": "01912-345678"})
    assert form.is_valid(), form.errors
    assert form.save().phone == "+8801912345678"
    # The same number written another way is caught by unique=True.
    assert list(CustomerForm({"phone": "880 1912 345678"}).errors) == ["phone"]
    assert list(CustomerForm({"phone": "nope"}).errors) == ["phone"]


def test_drf_serializer():
    serializer = CustomerSerializer(data={"phone": "০১৮১২-৩৪৫৬৭৮"})
    assert serializer.is_valid(), serializer.errors
    assert serializer.save().phone == "+8801812345678"
    # The same number written another way is a duplicate, not a database error.
    again = CustomerSerializer(data={"phone": "8801812345678"})
    assert not again.is_valid()
    assert again.errors["phone"][0].code == "unique"

    serializer = CustomerSerializer(data={"phone": "01212345678", "other": "x"})
    assert not serializer.is_valid()
    # "other" has no validator in the serializer: DRF takes it from the model field.
    assert {name: errors[0].code for name, errors in serializer.errors.items()} == {
        "phone": "invalid_phone",
        "other": "invalid_phone",
    }


def test_works_in_migrations():
    source, imports = MigrationWriter.serialize(Customer._meta.get_field("phone"))
    assert "validators=[bd_phone.django.validate_phone]" in source
    assert "import bd_phone.django" in imports


def test_bd_phone_does_not_need_django():
    code = "import sys, bd_phone; sys.exit('django' in sys.modules)"
    assert subprocess.run([sys.executable, "-c", code]).returncode == 0
