import { CheckCircle2 } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

export function WelcomePage() {
  const [params] = useSearchParams()
  const isManager = params.get('role') === 'manager'
  return (
    <div className="mx-auto max-w-lg px-4 py-16 text-center">
      <Card className="p-10">
        <CheckCircle2 className="mx-auto size-14 text-brand-600" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold">Welcome to Food Exploria!</h1>
        <p className="mt-2 text-stone-600">
          {isManager
            ? 'Your manager account has been created. Log in to add your restaurant and your dishes.'
            : 'Your account has been created. Log in to start ordering.'}
        </p>
        <Button asChild className="mt-6">
          <Link to={isManager ? '/manager/login' : '/login'}>{isManager ? 'Manager Login' : 'User Login'}</Link>
        </Button>
      </Card>
    </div>
  )
}
