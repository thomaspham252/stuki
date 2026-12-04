from typing import List, Optional, Set
from sqlalchemy.orm import Session
from app.repositories.category_repository import CategoryRepository
from app.models.category import Category
from app.schemas.category import CategoryTreeResponse, CategoryResponse, BreadcrumbItem


class CategoryService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = CategoryRepository(db)

    def get_all(self) -> List[CategoryResponse]:
        categories = self.repo.get_all()
        return [CategoryResponse.model_validate(c) for c in categories]

    def get_tree(self) -> List[CategoryTreeResponse]:
        """
        Build nested category tree from flat list of categories.
        """
        all_categories = self.repo.get_all()
        cat_map = {}
        for c in all_categories:
            cat_map[c.id] = CategoryTreeResponse(
                id=c.id,
                name=c.name,
                slug=c.slug,
                parent_id=c.parent_id,
                children=[]
            )

        tree = []
        for c in all_categories:
            node = cat_map[c.id]
            if c.parent_id and c.parent_id in cat_map:
                cat_map[c.parent_id].children.append(node)
            else:
                tree.append(node)

        return tree

    def get_breadcrumb(self, category: Optional[Category]) -> List[BreadcrumbItem]:
        if not category:
            return []
        ancestors = self.repo.get_ancestors(category)
        return [BreadcrumbItem(id=c.id, name=c.name, slug=c.slug) for c in ancestors]

    def get_descendant_category_ids_by_slug(self, slug: str) -> Optional[Set[int]]:
        category = self.repo.get_by_slug(slug)
        if not category:
            return None
        return self.repo.get_descendant_ids(category.id)
