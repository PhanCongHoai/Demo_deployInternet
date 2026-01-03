from django.core.management.base import BaseCommand
from listings.models import Post
from common.openai_client import get_openai_client
from common.chroma_client import get_listings_collection

import numbers


def json_to_text(value):
    """
    Chuyển JSON (dict/list/primitive) thành 1 chuỗi text để nhét vào embedding.
    Làm kiểu generic cho chắc, huynh không cần nhớ cấu trúc chi tiết.
    """
    if value is None:
        return ""
    if isinstance(value, str):
        return value
    if isinstance(value, numbers.Number):
        return str(value)
    if isinstance(value, dict):
        parts = []
        for k, v in value.items():
            t = json_to_text(v)
            if t:
                parts.append(f"{k}: {t}")
        return ", ".join(parts)
    if isinstance(value, (list, tuple)):
        parts = [json_to_text(v) for v in value]
        return ", ".join([p for p in parts if p])
    return str(value)


class Command(BaseCommand):
    help = "Sync Post APPROVED (hoặc tất cả) sang Chroma để semantic search"

    def handle(self, *args, **options):
        client = get_openai_client()
        collection = get_listings_collection()

        # Huynh tùy chọn filter: ở đây đệ lọc is_deleted=False
        posts = Post.objects.filter(is_deleted=False).order_by("created_at")

        if not posts.exists():
            self.stdout.write(self.style.WARNING("Không có Post nào để sync"))
            return

        ids = []
        docs = []
        metadatas = []

        for p in posts:
            # Convert JSON -> text
            addr_text   = json_to_text(p.address)
            loc_text    = json_to_text(p.location)
            detail_text = json_to_text(p.details)
            other_text  = json_to_text(p.other_info)

            # Thử rút district/city từ JSON (tuỳ schema, huynh chỉnh nếu muốn)
            district = None
            city     = None
            if isinstance(p.address, dict):
                district = p.address.get("district") or p.address.get("district_name")
                city = (
                    p.address.get("city")
                    or p.address.get("province")
                    or p.address.get("province_name")
                )

            ids.append(p.id)  # id của huynh đã là string rồi

            docs.append(
                f"Mã tin {p.id}. {p.title}\n"
                f"Mô tả: {p.description}\n"
                f"Địa chỉ: {addr_text}\n"
                f"Vị trí: {loc_text}\n"
                f"Chi tiết: {detail_text}\n"
                f"Thông tin khác: {other_text}\n"
                f"Diện tích: {p.area} m2. "
                f"Giá: {float(p.price)} VND.\n"
            )

            metadatas.append({
                "post_id": p.id,
                "price": float(p.price),
                "area": float(p.area) if p.area is not None else None,
                "district": district,
                "city": city,
                "category_id": p.category_id,
                "post_type_id": p.post_type_id,
            })

        # Embed 1 lần cho cả list docs
        emb_resp = client.embeddings.create(
            model="text-embedding-3-large",
            input=docs,
        )
        vectors = [item.embedding for item in emb_resp.data]

        collection.upsert(
            ids=ids,
            embeddings=vectors,
            metadatas=metadatas,
            documents=docs,
        )

        self.stdout.write(self.style.SUCCESS(f"Đã sync {len(ids)} Post sang Chroma"))
