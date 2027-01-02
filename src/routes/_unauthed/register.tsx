import { createFileRoute, Link, redirect } from '@tanstack/react-router'

import { Card, CardContent } from '~/components/ui/card'
import { RegisterForm } from '~/features/auth/components/register-form'
import { getRegistrationAllowed } from '~/features/auth/data/get-registration-allowed'

export const Route = createFileRoute('/_unauthed/register')({
  loader: async () => {
    if (!(await getRegistrationAllowed())) throw redirect({ to: '/login' })
  },
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <>
      <Card>
        <CardContent>
          <RegisterForm />
        </CardContent>
      </Card>
      <div className="text-center">
        Already have an account? <Link to="/login">Log in</Link>
      </div>
    </>
  )
}
