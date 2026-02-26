"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar, Search, LogOut, PackageOpen, User as UserIcon, Mail, Send, X } from 'lucide-react';
import api from '../../lib/api';

interface Evidence {
    fileUrl: string;
}

interface PickingList {
    id: number;
    number: string;
    createdAt: string;
    user: { username: string };
    evidences: Evidence[];
}

export default function Dashboard() {
    const [lists, setLists] = useState<PickingList[]>([]);
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [isAdmin, setIsAdmin] = useState(false);
    const router = useRouter();

    // Estados para pre-correo
    const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
    const [sendingEmail, setSendingEmail] = useState(false);
    const [selectedPicking, setSelectedPicking] = useState<PickingList | null>(null);
    const [emailData, setEmailData] = useState({ to: '', subject: '', message: '' });
    const [emailFeedback, setEmailFeedback] = useState<{ type: 'success' | 'error', msg: string, url?: string } | null>(null);

    useEffect(() => {
        // Verificar sesión
        const token = localStorage.getItem('token');
        if (!token) {
            router.push('/');
            return;
        }
        const userStr = localStorage.getItem('user');
        if (userStr) {
            setIsAdmin(JSON.parse(userStr).role === 'ADMIN');
        }
        fetchData(date);
    }, [date, router]);

    const fetchData = async (selectedDate: string) => {
        try {
            setLoading(true);
            const res = await api.get(`/picking-lists?date=${selectedDate}`);
            setLists(res.data);
        } catch (error) {
            console.error(error);
            if ((error as any).response?.status === 401) {
                localStorage.removeItem('token');
                router.push('/');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        router.push('/');
    };

    const filteredLists = lists.filter(list =>
        list.number.toLowerCase().includes(searchQuery.toLowerCase()) ||
        list.user.username.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const openEmailModal = (list: PickingList) => {
        setSelectedPicking(list);
        setEmailData({
            to: '',
            subject: `Evidencias de Auditoría: PK-${list.number}`,
            message: `Hola,\n\nAdjunto las evidencias fotográficas correspondientes a la auditoría del Picking List: PK-${list.number}, registrada por ${list.user.username}.`
        });
        setEmailFeedback(null);
        setIsEmailModalOpen(true);
    };

    const handleSendEmail = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedPicking) return;

        try {
            setSendingEmail(true);
            const res = await api.post('/email/send', {
                to: emailData.to,
                subject: emailData.subject,
                message: emailData.message,
                pickingListId: selectedPicking.id
            });
            setEmailFeedback({ type: 'success', msg: 'Correo enviado correctamente', url: res.data.previewUrl });

            // Cerrar automáticamente después de unos segundos en caso de éxito
            setTimeout(() => {
                if (isEmailModalOpen) setIsEmailModalOpen(false);
            }, 5000);
        } catch (error) {
            console.error(error);
            setEmailFeedback({ type: 'error', msg: 'Hubo un error al enviar el correo.' });
        } finally {
            setSendingEmail(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
            <header className="bg-white shadow">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <PackageOpen className="text-blue-600 w-8 h-8" />
                        <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-blue-500">
                            Auditoría Scania
                        </h1>
                    </div>
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => router.push('/users')}
                            className="flex items-center gap-1 text-gray-600 hover:text-blue-600 transition-colors font-medium bg-gray-100 px-3 py-1.5 rounded-lg"
                        >
                            <UserIcon className="w-5 h-5" /> Usuarios
                        </button>
                        <button
                            onClick={handleLogout}
                            className="flex items-center gap-2 text-gray-600 hover:text-red-600 transition-colors font-medium"
                        >
                            <LogOut className="w-5 h-5" /> Salir
                        </button>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h2 className="text-xl font-semibold">Picking Lists</h2>
                        <p className="text-gray-500 text-sm">Visualiza las auditorías registradas por día</p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex items-center bg-white rounded-lg shadow-sm border border-gray-200 focus-within:ring-2 focus-within:ring-blue-500 overflow-hidden w-full sm:w-64">
                            <div className="pl-3 text-gray-400">
                                <Search className="w-5 h-5" />
                            </div>
                            <input
                                type="text"
                                placeholder="Buscar picking list..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full px-3 py-2 border-none focus:outline-none focus:ring-0"
                            />
                        </div>

                        <div className="relative flex items-center bg-white rounded-lg shadow-sm border border-gray-200 focus-within:ring-2 focus-within:ring-blue-500 overflow-hidden w-full sm:w-auto">
                            <div className="pl-3 text-gray-400">
                                <Calendar className="w-5 h-5" />
                            </div>
                            <input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="w-full px-3 py-2 border-none focus:outline-none focus:ring-0 cursor-pointer"
                            />
                        </div>
                    </div>
                </div>

                {loading ? (
                    <div className="flex justify-center py-20">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                    </div>
                ) : filteredLists.length === 0 ? (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center text-gray-500">
                        <Search className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                        <h3 className="text-lg font-medium text-gray-900 mb-1">No hay registros</h3>
                        <p>No se han encontrado picking lists para mostrar.</p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-4">
                        {filteredLists.map((list) => (
                            <div key={list.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow flex flex-col md:flex-row">
                                <div className="p-5 border-b md:border-b-0 md:border-r border-gray-100 bg-gray-50/50 flex flex-col justify-center items-start md:w-64 gap-2">
                                    <span className="bg-blue-100 text-blue-800 text-sm font-bold px-3 py-1 rounded-full">
                                        #{list.number}
                                    </span>
                                    <div className="flex items-center gap-2 mt-2 text-gray-700">
                                        <UserIcon className="w-4 h-4 text-gray-400" />
                                        <span className="font-medium text-sm">{list.user.username}</span>
                                    </div>
                                    <span className="text-xs text-gray-500 font-medium">
                                        {format(new Date(list.createdAt), "HH:mm")}
                                    </span>
                                    <button
                                        onClick={() => openEmailModal(list)}
                                        className="mt-3 flex items-center justify-center gap-1 w-full bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm font-medium py-1.5 px-3 rounded-md transition-colors border border-blue-200"
                                    >
                                        <Mail className="w-4 h-4" /> Enviar por Correo
                                    </button>
                                </div>

                                <div className="p-5 flex-1 inline-flex items-center overflow-hidden">
                                    <div className="w-full">
                                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Evidencias ({list.evidences.length})</p>
                                        {list.evidences.length > 0 ? (
                                            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                                                {list.evidences.map((ev, idx) => (
                                                    <div key={idx} className="w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-gray-100 relative group cursor-pointer border border-gray-200">
                                                        <img
                                                            src={`${api.defaults.baseURL}${ev.fileUrl}`}
                                                            alt={`Evidencia ${idx + 1}`}
                                                            className="object-cover w-full h-full group-hover:scale-110 transition-transform duration-300"
                                                            onClick={() => window.open(`${api.defaults.baseURL}${ev.fileUrl}`, '_blank')}
                                                        />
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-sm text-gray-400 italic">Sin evidencias fotográficas</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            {/* Modal Pre-correo */}
            {isEmailModalOpen && selectedPicking && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                            <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                                <Mail className="w-5 h-5 text-blue-600" /> Nuevo Correo
                            </h3>
                            <button onClick={() => setIsEmailModalOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="p-6 overflow-y-auto">
                            <form id="emailForm" onSubmit={handleSendEmail} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Para (Destinatario): <span className="text-xs text-gray-500 font-normal ml-1">(puedes separar varios con coma o espacio)</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        placeholder="ejemplo@correo.com, otro@correo.com"
                                        value={emailData.to}
                                        onChange={(e) => setEmailData({ ...emailData, to: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Asunto:</label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                        value={emailData.subject}
                                        onChange={(e) => setEmailData({ ...emailData, subject: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Mensaje Opcional:</label>
                                    <textarea
                                        rows={4}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        value={emailData.message}
                                        onChange={(e) => setEmailData({ ...emailData, message: e.target.value })}
                                    ></textarea>
                                </div>
                                <div className="bg-blue-50 text-blue-800 p-3 rounded-lg text-sm flex items-start gap-2 border border-blue-100">
                                    <PackageOpen className="w-5 h-5 flex-shrink-0 mt-0.5" />
                                    <p>Las <strong>{selectedPicking.evidences.length} evidencias fotográficas</strong> del Picking List #{selectedPicking.number} se adjuntarán automáticamente a este correo.</p>
                                </div>

                                {emailFeedback && (
                                    <div className={`p-3 rounded-lg text-sm font-medium border ${emailFeedback.type === 'success' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'}`}>
                                        {emailFeedback.msg}
                                        {emailFeedback.url && (
                                            <div className="mt-2">
                                                <a href={emailFeedback.url} target="_blank" rel="noreferrer" className="underline inline-flex items-center gap-1">
                                                    Ver previsualización del correo completo 👀
                                                </a>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </form>
                        </div>

                        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setIsEmailModalOpen(false)}
                                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors font-medium text-sm"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                form="emailForm"
                                disabled={sendingEmail}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm flex items-center gap-2 disabled:opacity-70"
                            >
                                {sendingEmail ? (
                                    <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> Enviando...</>
                                ) : (
                                    <><Send className="w-4 h-4" /> Enviar Correo</>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
