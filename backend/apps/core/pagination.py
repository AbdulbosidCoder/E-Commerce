from rest_framework.exceptions import ValidationError
from rest_framework.pagination import BasePagination
from rest_framework.response import Response

MAX_PAGE = 500


class NextPagePagination(BasePagination):
    """Umumiy sonni sanamaydi (katta jadvalda sekin), faqat keyingi sahifa borligini aytadi."""

    page_size = 20

    def paginate_queryset(self, queryset, request, view=None):
        raw = request.query_params.get("page", "1")
        if not raw.isascii() or not raw.isdigit() or not 1 <= int(raw[:9]) <= MAX_PAGE:
            raise ValidationError({"page": [f"1 dan {MAX_PAGE} gacha bo'lsin"]})
        page = int(raw)
        start = (page - 1) * self.page_size
        rows = list(queryset[start : start + self.page_size + 1])
        self.next_page = page + 1 if len(rows) > self.page_size and page < MAX_PAGE else None
        return rows[: self.page_size]

    def get_paginated_response(self, data):
        return Response({"results": data, "next_page": self.next_page})

    def get_paginated_response_schema(self, schema):
        return {
            "type": "object",
            "required": ["results", "next_page"],
            "properties": {
                "results": schema,
                "next_page": {"type": "integer", "nullable": True, "example": 2},
            },
        }

    def get_schema_operation_parameters(self, view):
        return [
            {"name": "page", "in": "query", "required": False, "schema": {"type": "integer", "default": 1}}
        ]
