from rest_framework.permissions import BasePermission


class HasRole(BasePermission):
    required_role = None

    def has_permission(self, request, view):
        user = request.user
        return bool(user and user.is_authenticated
                    and user.role == self.required_role)


class IsCustomer(HasRole):
    required_role = "customer"
    message = "Only customers can do this."


class IsStylist(HasRole):
    required_role = "stylist"
    message = "Only stylists can do this."