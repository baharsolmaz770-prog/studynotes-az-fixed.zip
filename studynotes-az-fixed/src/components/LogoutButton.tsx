export default function LogoutButton({ className = 'btn-outline' }: { className?: string }) {
  return (
    <form action="/api/logout" method="post">
      <button type="submit" className={className}>Çıxış</button>
    </form>
  );
}
