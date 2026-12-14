import { useState } from 'react'
import FeedTabs from '../components/feed/FeedTabs'
import JobPostList from '../components/feed/JobPostList'
import ProfileLayout from '../components/ProfileLayout'
import { useAuth } from '../hooks/useAuth'
import useTaskFeed from '../hooks/useTaskFeed'
import { getMyTasks } from '../services/api'
import '../styles/feed.css'
import '../styles/tasks.css'

// Fungsi modul (identitas stabil) agar useTaskFeed tidak memuat ulang terus.
const fetchAsRunner = (params) => getMyTasks('runner', params)
const fetchAsRequester = (params) => getMyTasks('requester', params)
const DONE_PARAMS = { status: 'confirmed' }

function WorkHistory() {
  const { user, profile } = useAuth()
  const [activeTab, setActiveTab] = useState('Sebagai pelaksana')

  const feed = useTaskFeed(
    activeTab === 'Sebagai pelaksana' ? fetchAsRunner : fetchAsRequester,
    DONE_PARAMS,
  )

  const isRunnerTab = activeTab === 'Sebagai pelaksana'

  return (
    <ProfileLayout
      user={user}
      profile={profile}
      pageTitle="Riwayat Pekerjaan"
      activeSection="history"
    >
      <div className="profile-information-header">
        <div>
          <h3>Riwayat Pekerjaan</h3>
          <p>Tugas yang sudah selesai dan dikonfirmasi.</p>
        </div>
      </div>

      <section className="profile-activity-grid" aria-label="Ringkasan">
        <article className="profile-activity-card">
          <i className="bi bi-check2-circle"></i>
          <strong>{user.completed_tasks_count ?? 0}</strong>
          <span>Total tugas selesai dikerjakan</span>
        </article>
      </section>

      <FeedTabs
        tabs={['Sebagai pelaksana', 'Sebagai pemilik']}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <JobPostList
        tasks={feed.tasks}
        status={feed.status}
        error={feed.error}
        onRetry={feed.reload}
        hasMore={feed.hasMore}
        loadingMore={feed.loadingMore}
        onLoadMore={feed.loadMore}
        currentUserId={user.id}
        showRole
        emptyTitle={isRunnerTab ? 'Belum ada tugas yang kamu selesaikan' : 'Belum ada tugasmu yang selesai'}
        emptyDescription={
          isRunnerTab
            ? 'Tugas yang selesai dan dikonfirmasi pemiliknya akan muncul di sini.'
            : 'Tugas yang sudah kamu konfirmasi selesai akan muncul di sini.'
        }
      />
    </ProfileLayout>
  )
}

export default WorkHistory