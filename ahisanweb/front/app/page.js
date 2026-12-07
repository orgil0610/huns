import { redirect } from 'next/navigation';

// No role question any more: everyone lands in the shop. Herders sign in from the top bar.
export default function Home() {
  redirect('/shop');
}
