export type OpportunityCategory =
  | 'internship'
  | 'research'
  | 'hackathon'
  | 'workshop'
  | 'scholarship'
  | 'club_event'

export interface Opportunity {
  id: string
  title: string
  organization: string
  category: OpportunityCategory
  deadline: string
  location: string
  summary: string
  applyUrl?: string
  tags: string[]
  isPublished: boolean
  createdAt: string
}

export interface CreateOpportunityInput {
  title: string
  organization: string
  category: OpportunityCategory
  deadline: string
  location: string
  summary: string
  applyUrl?: string
  tags?: string[]
  isPublished?: boolean
}

export type UpdateOpportunityInput = Partial<CreateOpportunityInput>
