from typing import List, Optional, Set
from sqlalchemy.orm import Session
from sqlalchemy import select
from app.models.category import Category


class CategoryRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, category_id: int) -> Optional[Category]:
        return self.db.query(Category).filter(Category.id == category_id).first()

    def get_by_slug(self, slug: str) -> Optional[Category]:
        return self.db.query(Category).filter(Category.slug == slug).first()

    def get_all(self) -> List[Category]:
        return self.db.query(Category).order_by(Category.name.asc()).all()

    def get_root_categories(self) -> List[Category]:
        return self.db.query(Category).filter(Category.parent_id.is_(None)).order_by(Category.name.asc()).all()

    def get_descendant_ids(self, category_id: int) -> Set[int]:
        """
        Recursively collect category_id and all its child/grandchild category IDs.
        """
        descendant_ids = {category_id}
        queue = [category_id]

        while queue:
            current_id = queue.pop(0)
            children = self.db.query(Category.id).filter(Category.parent_id == current_id).all()
            for child in children:
                c_id = child[0]
                if c_id not in descendant_ids:
                    descendant_ids.add(c_id)
                    queue.append(c_id)

        return descendant_ids

    def get_ancestors(self, category: Category) -> List[Category]:
        """
        Collect breadcrumb chain starting from root down to current category.
        """
        chain = []
        curr = category
        visited = set()

        while curr and curr.id not in visited:
            chain.append(curr)
            visited.add(curr.id)
            if curr.parent_id:
                curr = self.get_by_id(curr.parent_id)
            else:
                break

        chain.reverse()
        return chain

    def create(self, name: str, slug: str, parent_id: Optional[int] = None) -> Category:
        category = Category(name=name, slug=slug, parent_id=parent_id)
        self.db.add(category)
        self.db.commit()
        self.db.refresh(category)
        return category

    def update(self, category: Category, name: Optional[str] = None, slug: Optional[str] = None, parent_id: Optional[int] = None) -> Category:
        if name is not None:
            category.name = name
        if slug is not None:
            category.slug = slug
        if parent_id is not None:
            category.parent_id = parent_id
        self.db.commit()
        self.db.refresh(category)
        return category

    def delete(self, category: Category) -> None:
        self.db.delete(category)
        self.db.commit()
