import { Link } from 'react-router-dom'
import { Button, Card } from '@/components/ui'

export default function NotFoundPage() {
  return (
    <section className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
      <Card tone="white" className="border-2 border-charcoal">
        <p className="font-mono text-xs uppercase tracking-widest text-forest">ERROR // 404</p>
        <h1 className="mt-3 font-heading text-3xl font-bold text-charcoal">
          Route Not Found
        </h1>
        <p className="mt-2 text-sm text-charcoal/75">
          The requested campus endpoint does not exist in this application build.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/">
            <Button variant="primary" size="md">
              Return to Overview
            </Button>
          </Link>
          <Link to="/student/dashboard">
            <Button variant="outline" size="md">
              Student Portal
            </Button>
          </Link>
        </div>
      </Card>
    </section>
  )
}
