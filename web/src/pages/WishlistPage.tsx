import { Link } from 'react-router-dom';
import { useWishlist } from '../features/wishlist/store';
import { WishlistPanel } from '../features/wishlist/WishlistPanel';

export function WishlistPage() {
  const wishlist = useWishlist();
  return (
    <main className="page__main" id="content">
      <title>Мой список — BookNest</title>
      <WishlistPanel
        headingLevel="h1"
        items={wishlist.items}
        onRemove={wishlist.remove}
        renderTitle={(item) => (
          <Link className="wishlist__title" to={`/books/${item.id}`}>
            {item.title} — {item.author}
          </Link>
        )}
      />
    </main>
  );
}
