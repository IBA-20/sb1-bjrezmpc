import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../supabaseClient'
import Layout from '../components/Layout'
import { QURAN_SURAHS } from '../utils/quranData'

export default function Evaluations() {
  const { teacher } = useAuth()
  const [students, setStudents] = useState([])
  const [evaluations, setEvaluations] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAddModal, setShowAddModal] = useState(false)
  const [filterStudent, setFilterStudent] = useState('all')

  useEffect(() => {
    if (teacher) {
      loadData()
    }
  }, [teacher])

  const loadData = async () => {
    try {
      const [studentsData, evaluationsData] = await Promise.all([
        supabase
          .from('students')
          .select('*')
          .eq('teacher_id', teacher.id)
          .eq('is_active', true)
          .order('full_name', { ascending: true }),
        supabase
          .from('evaluations')
          .select(`
            *,
            students (full_name)
          `)
          .eq('teacher_id', teacher.id)
          .order('evaluation_date', { ascending: false }),
      ])

      setStudents(studentsData.data || [])
      setEvaluations(evaluationsData.data || [])
    } catch (error) {
      console.error('Error loading data:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredEvaluations = filterStudent === 'all'
    ? evaluations
    : evaluations.filter(e => e.student_id === filterStudent)

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
            <p className="text-gray-600">جاري التحميل...</p>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">التقييمات</h2>
            <p className="text-gray-600 mt-1">تقييم أداء الطلاب وتسجيل التقدم</p>
          </div>
          <button onClick={() => setShowAddModal(true)} className="btn-primary">
            + إضافة تقييم
          </button>
        </div>

        <div className="card">
          <label htmlFor="filterStudent" className="block text-sm font-semibold text-gray-700 mb-2">
            تصفية حسب الطالب
          </label>
          <select
            id="filterStudent"
            value={filterStudent}
            onChange={(e) => setFilterStudent(e.target.value)}
            className="input-field max-w-xs"
          >
            <option value="all">جميع الطلاب</option>
            {students.map((student) => (
              <option key={student.id} value={student.id}>
                {student.full_name}
              </option>
            ))}
          </select>
        </div>

        {filteredEvaluations.length === 0 ? (
          <div className="card text-center py-12">
            <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">لا توجد تقييمات</h3>
            <p className="text-gray-600 mb-4">ابدأ بإضافة تقييم للطلاب</p>
            <button onClick={() => setShowAddModal(true)} className="btn-primary">
              إضافة تقييم
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredEvaluations.map((evaluation) => (
              <div key={evaluation.id} className="card">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-bold text-lg text-gray-900">{evaluation.students.full_name}</h3>
                    <p className="text-sm text-gray-600">
                      {new Date(evaluation.evaluation_date).toLocaleDateString('ar-SA', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-700">السورة:</span>
                    <span className="font-bold text-emerald-600">{evaluation.surah_name}</span>
                  </div>

                  <div className="flex gap-2">
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      evaluation.memorization_status === 'completed'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}>
                      {evaluation.memorization_status === 'completed' ? 'مكتمل' : 'قيد المراجعة'}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                      evaluation.performance_rating === 'excellent'
                        ? 'bg-green-100 text-green-700'
                        : evaluation.performance_rating === 'good'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-orange-100 text-orange-700'
                    }`}>
                      {evaluation.performance_rating === 'excellent'
                        ? 'ممتاز'
                        : evaluation.performance_rating === 'good'
                        ? 'جيد'
                        : 'يحتاج تحسين'}
                    </span>
                  </div>

                  {evaluation.notes && (
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <p className="text-sm font-semibold text-gray-700 mb-1">ملاحظات:</p>
                      <p className="text-sm text-gray-600">{evaluation.notes}</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAddModal && (
        <AddEvaluationModal
          teacherId={teacher.id}
          students={students}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false)
            loadData()
          }}
        />
      )}
    </Layout>
  )
}

function AddEvaluationModal({ teacherId, students, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    student_id: '',
    evaluation_date: new Date().toISOString().split('T')[0],
    surah_name: '',
    surah_number: '',
    memorization_status: 'under_review',
    performance_rating: 'good',
    notes: '',
    mark_as_completed: false,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setFormData({
      ...formData,
      [name]: type === 'checkbox' ? checked : value,
    })
  }

  const handleSurahSelect = (e) => {
    const selectedSurah = QURAN_SURAHS.find(s => s.number === parseInt(e.target.value))
    if (selectedSurah) {
      setFormData({
        ...formData,
        surah_number: selectedSurah.number,
        surah_name: selectedSurah.name,
      })
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const evaluationData = {
        student_id: formData.student_id,
        teacher_id: teacherId,
        evaluation_date: formData.evaluation_date,
        surah_name: formData.surah_name,
        memorization_status: formData.memorization_status,
        performance_rating: formData.performance_rating,
        notes: formData.notes,
      }

      const { error: evalError } = await supabase
        .from('evaluations')
        .insert([evaluationData])

      if (evalError) throw evalError

      if (formData.mark_as_completed && formData.memorization_status === 'completed') {
        const { error: progressError } = await supabase
          .from('surah_progress')
          .insert([
            {
              student_id: formData.student_id,
              teacher_id: teacherId,
              surah_name: formData.surah_name,
              surah_number: parseInt(formData.surah_number),
              completion_date: formData.evaluation_date,
            },
          ])

        if (progressError && !progressError.message.includes('duplicate')) {
          throw progressError
        }
      }

      onSuccess()
    } catch (err) {
      setError('حدث خطأ أثناء إضافة التقييم')
      console.error('Error adding evaluation:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-lg max-w-md w-full p-6 my-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-900">إضافة تقييم جديد</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-center">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="student_id" className="block text-sm font-semibold text-gray-700 mb-2">
              الطالب *
            </label>
            <select
              id="student_id"
              name="student_id"
              value={formData.student_id}
              onChange={handleChange}
              className="input-field"
              required
              disabled={loading}
            >
              <option value="">اختر طالب</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.full_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="evaluation_date" className="block text-sm font-semibold text-gray-700 mb-2">
              تاريخ التقييم *
            </label>
            <input
              id="evaluation_date"
              name="evaluation_date"
              type="date"
              value={formData.evaluation_date}
              onChange={handleChange}
              className="input-field"
              required
              disabled={loading}
            />
          </div>

          <div>
            <label htmlFor="surah_number" className="block text-sm font-semibold text-gray-700 mb-2">
              السورة *
            </label>
            <select
              id="surah_number"
              name="surah_number"
              value={formData.surah_number}
              onChange={handleSurahSelect}
              className="input-field"
              required
              disabled={loading}
            >
              <option value="">اختر سورة</option>
              {QURAN_SURAHS.map((surah) => (
                <option key={surah.number} value={surah.number}>
                  {surah.number}. {surah.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="memorization_status" className="block text-sm font-semibold text-gray-700 mb-2">
              حالة الحفظ *
            </label>
            <select
              id="memorization_status"
              name="memorization_status"
              value={formData.memorization_status}
              onChange={handleChange}
              className="input-field"
              required
              disabled={loading}
            >
              <option value="under_review">قيد المراجعة</option>
              <option value="completed">مكتمل</option>
            </select>
          </div>

          <div>
            <label htmlFor="performance_rating" className="block text-sm font-semibold text-gray-700 mb-2">
              التقييم *
            </label>
            <select
              id="performance_rating"
              name="performance_rating"
              value={formData.performance_rating}
              onChange={handleChange}
              className="input-field"
              required
              disabled={loading}
            >
              <option value="excellent">ممتاز</option>
              <option value="good">جيد</option>
              <option value="needs_improvement">يحتاج تحسين</option>
            </select>
          </div>

          {formData.memorization_status === 'completed' && (
            <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-lg">
              <input
                id="mark_as_completed"
                name="mark_as_completed"
                type="checkbox"
                checked={formData.mark_as_completed}
                onChange={handleChange}
                className="w-5 h-5 text-emerald-600"
                disabled={loading}
              />
              <label htmlFor="mark_as_completed" className="text-sm font-semibold text-gray-700">
                تسجيل السورة في قائمة السور المحفوظة
              </label>
            </div>
          )}

          <div>
            <label htmlFor="notes" className="block text-sm font-semibold text-gray-700 mb-2">
              ملاحظات
            </label>
            <textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              className="input-field resize-none"
              rows="3"
              disabled={loading}
              placeholder="أضف ملاحظات إضافية..."
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? 'جاري الإضافة...' : 'إضافة التقييم'}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="btn-secondary flex-1"
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
