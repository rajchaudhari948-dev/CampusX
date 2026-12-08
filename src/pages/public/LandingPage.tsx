import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import {
  AiCampusBrainSection,
  CampusIntroSection,
  CampusProblemSection,
  CampusPulseSection,
  FinalCtaSection,
  HeroSection,
  OpportunityRadarSection,
  SmartCampusMapSection,
} from '@/components/landing'
import { useReducedMotion } from '@/hooks'

export default function LandingPage() {
  const { hash } = useLocation()
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    if (!hash) return
    const target = document.querySelector(hash)
    if (!target) return
    target.scrollIntoView({
      behavior: reducedMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }, [hash, reducedMotion])

  return (
    <div>
      <HeroSection />
      <CampusProblemSection />
      <CampusIntroSection />
      <AiCampusBrainSection />
      <SmartCampusMapSection />
      <OpportunityRadarSection />
      <CampusPulseSection />
      <FinalCtaSection />
    </div>
  )
}
