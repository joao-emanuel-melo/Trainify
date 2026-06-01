import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { BookOpen, Play, CheckCircle, Clock, Video, FileText, ChevronDown } from 'lucide-react';
import api from '../services/api';

interface Lesson {
  id: string;
  title: string;
  lessonType: string;
}

interface Module {
  id: string;
  title: string;
  description: string;
  lessons: Lesson[];
}

interface Course {
  id: string;
  title: string;
  description: string;
  instructor: { name: string; avatar?: string };
  modules: Module[];
}

export const CourseDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    const fetchCourse = async () => {
      try {
        const response = await api.get(`/courses/${id}`);
        setCourse(response.data);
      } catch (err) {
        console.error('Erro ao buscar curso', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCourse();
  }, [id]);

  const handleEnroll = async () => {
    try {
      setEnrolling(true);
      await api.post(`/courses/${id}/enroll`);
      alert('Matrícula realizada com sucesso!');
      navigate('/content');
    } catch (err: any) {
      if (err.response?.status === 409) {
        alert('Você já está matriculado neste curso!');
        navigate('/content');
      } else {
        alert('Erro ao realizar matrícula.');
      }
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full"><div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" /></div>;
  }

  if (!course) {
    return <div className="text-center p-8">Curso não encontrado.</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 p-8 animate-in fade-in duration-500">
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-8 shadow-sm border border-slate-200 dark:border-slate-700">
        <h1 className="text-4xl font-bold text-slate-900 dark:text-white mb-4">{course.title}</h1>
        <p className="text-lg text-slate-600 dark:text-slate-300 mb-8 leading-relaxed">
          {course.description}
        </p>
        
        <div className="flex items-center gap-4 mb-8 p-4 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-100 dark:border-slate-700">
          <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold overflow-hidden">
            {course.instructor?.avatar ? (
              <img src={course.instructor.avatar} alt="Instrutor" className="w-full h-full object-cover" />
            ) : (
               course.instructor?.name?.charAt(0) || 'I'
            )}
          </div>
          <div>
            <p className="text-sm text-slate-500">Instrutor</p>
            <p className="font-medium text-slate-900 dark:text-white">{course.instructor?.name || 'Não informado'}</p>
          </div>
        </div>

        <button 
          onClick={handleEnroll}
          disabled={enrolling}
          className="w-full md:w-auto px-8 py-4 bg-primary text-white font-bold rounded-xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/25 disabled:opacity-50 flex items-center justify-center gap-2 text-lg"
        >
          {enrolling ? <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" /> : <Play className="w-5 h-5 fill-current" />}
          Matricular-se Agora
        </button>
      </div>

      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-primary" />
          Conteúdo do Curso
        </h2>
        
        <div className="space-y-4">
          {course.modules.map((mod, idx) => (
            <div key={mod.id} className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center cursor-pointer">
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white">Módulo {idx + 1}: {mod.title}</h3>
                  {mod.description && <p className="text-sm text-slate-500 mt-1">{mod.description}</p>}
                </div>
                <ChevronDown className="w-5 h-5 text-slate-400" />
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-700">
                {mod.lessons.map(less => (
                  <div key={less.id} className="p-4 flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    {less.lessonType === 'VIDEO' ? <Video className="w-4 h-4 text-slate-400" /> : <FileText className="w-4 h-4 text-slate-400" />}
                    <span className="text-slate-700 dark:text-slate-300 font-medium">{less.title}</span>
                  </div>
                ))}
                {mod.lessons.length === 0 && (
                  <div className="p-4 text-slate-500 text-sm">Nenhuma lição cadastrada.</div>
                )}
              </div>
            </div>
          ))}
          {course.modules.length === 0 && (
             <div className="text-center p-8 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-500">Nenhum módulo cadastrado.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CourseDetail;
