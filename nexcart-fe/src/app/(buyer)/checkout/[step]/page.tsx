import { redirect } from 'next/navigation'

export default function LegacyCheckoutStepRedirect() {
  redirect('/checkout')
}
