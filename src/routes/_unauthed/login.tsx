import { createFileRoute, Link } from '@tanstack/react-router'

import { Card, CardHeader } from '~/components/ui/card'
import { LoginForm } from '~/features/auth/components/login-form'
import { getRegistrationAllowed } from '~/features/auth/data/get-registration-allowed'

export const Route = createFileRoute('/_unauthed/login')({
  loader: () => getRegistrationAllowed(),
  component: LoginComponent,
})

function LoginComponent() {
  const registrationAllowed = Route.useLoaderData()

  return (
    <>
      <Card>
        <CardHeader>
          <LoginForm />
        </CardHeader>
      </Card>
      {registrationAllowed && (
        <div className="text-center">
          Don't have an account? <Link to="/register">Sign up!</Link>
        </div>
      )}
    </>
  )
}
