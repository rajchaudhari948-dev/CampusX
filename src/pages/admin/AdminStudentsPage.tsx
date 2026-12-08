import { useEffect, useState } from 'react'
import { Search, Users } from 'lucide-react'
import {
  Badge,
  Card,
  EmptyState,
  LoadingState,
  PaginationControls,
  SectionHeader,
} from '@/components/ui'
import { authService } from '@/services'
import { DEFAULT_PAGE_SIZE, type UserProfile } from '@/types'

export default function AdminStudentsPage() {
  const [students, setStudents] = useState<UserProfile[]>([])
  const [departments, setDepartments] = useState<string[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [totalCount, setTotalCount] = useState(0)
  const [totalPages, setTotalPages] = useState(1)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery)
      setPage(1)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchQuery])

  useEffect(() => {
    let cancelled = false
    void authService
      .listStudentDepartments()
      .then((depts) => {
        if (!cancelled) setDepartments(depts)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const res = await authService.listRegisteredStudents({
          page,
          pageSize,
          search: debouncedSearch,
          department: departmentFilter,
        })
        if (!cancelled) {
          setStudents(res.items)
          setTotalCount(res.totalCount)
          setTotalPages(res.totalPages)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load registered students.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [page, pageSize, debouncedSearch, departmentFilter])

  return (
    <div className="space-y-8">
      <SectionHeader
        kicker="04 // STUDENT MANAGEMENT"
        title="Registered Students"
        description="Search student directory and filter cohorts by academic department with server-side pagination."
        action={<Badge variant="lime">{totalCount} MATCHING</Badge>}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-charcoal/60"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by student name, email, or Student ID..."
            aria-label="Search students"
            className="w-full border border-charcoal bg-white py-2.5 pr-3 pl-9 text-xs text-charcoal"
          />
        </div>

        <select
          aria-label="Filter by department"
          value={departmentFilter}
          onChange={(e) => {
            setLoading(true)
            setDepartmentFilter(e.target.value)
            setPage(1)
          }}
          className="border border-charcoal bg-white px-3 py-2.5 text-xs text-charcoal"
        >
          <option value="all">Department: All Departments</option>
          {departments.map((dept) => (
            <option key={dept} value={dept}>
              Department: {dept}
            </option>
          ))}
        </select>
      </div>

      {error ? (
        <div role="alert" className="border border-charcoal bg-lime/50 p-4 text-sm text-charcoal">
          {error}
        </div>
      ) : null}

      {loading ? (
        <LoadingState label="Loading registered student profiles..." />
      ) : students.length === 0 ? (
        <EmptyState
          icon={Users}
          code="NO_STUDENTS"
          title="No matching students"
          description="Registered student accounts from public.profiles will appear here once students sign up."
        />
      ) : (
        <div className="space-y-4">
          <Card tone="white" padded={false} className="overflow-x-auto border-2 border-charcoal">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-charcoal bg-forest font-mono uppercase tracking-wider text-ivory">
                  <th className="px-4 py-3">Student ID</th>
                  <th className="px-4 py-3">Full Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Year</th>
                  <th className="px-4 py-3">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-soft-grey bg-white">
                {students.map((student) => (
                  <tr key={student.id} className="hover:bg-ivory/70">
                    <td className="px-4 py-3 font-mono font-semibold text-forest">
                      {student.studentId || '—'}
                    </td>
                    <td className="px-4 py-3 font-heading font-semibold text-charcoal">
                      {student.fullName}
                    </td>
                    <td className="px-4 py-3 text-charcoal/80">{student.email}</td>
                    <td className="px-4 py-3 text-charcoal/85">{student.department || '—'}</td>
                    <td className="px-4 py-3">
                      <Badge variant="neutral">{student.yearOfStudy || 'Unset'}</Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-charcoal/65">
                      {new Date(student.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          <PaginationControls
            page={page}
            pageSize={pageSize}
            totalCount={totalCount}
            totalPages={totalPages}
            isLoading={loading}
            onPageChange={(next) => {
              setLoading(true)
              setPage(next)
            }}
            onPageSizeChange={(size) => {
              setLoading(true)
              setPageSize(size)
              setPage(1)
            }}
          />
        </div>
      )}
    </div>
  )
}
