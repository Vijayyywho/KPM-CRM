import React from 'react';
import { motion } from 'framer-motion';
import { format, parseISO } from 'date-fns';
import { MessageSquare, Video, Camera, AlertCircle, ExternalLink, Calendar } from 'lucide-react';
import { Task } from '../types';

const itemVariants = {
    hidden: { opacity: 0, x: -20 },
    visible: { opacity: 1, x: 0 }
};

interface DeliverableCardProps {
    item: Task;
    type: 'post' | 'reel' | 'shoot';
    variant?: 'card' | 'list';
}

export const DeliverableCard = ({ item, type, variant = 'card' }: DeliverableCardProps) => {
    const isCompleted = ['Completed', 'Published', 'Closed'].includes(item.status);

    const colors = {
        post: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-100', hover: 'group-hover/title:text-blue-600', line: 'from-blue-400 to-blue-600', icon: MessageSquare },
        reel: { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-100', hover: 'group-hover/title:text-purple-600', line: 'from-purple-400 to-purple-600', icon: Video },
        shoot: { bg: 'bg-orange-50', text: 'text-orange-600', border: 'border-orange-100', hover: 'group-hover/title:text-orange-600', line: 'from-orange-400 to-orange-600', icon: Camera }
    };
    const theme = colors[type];
    const Icon = theme.icon;

    if (variant === 'list') {
        return (
            <motion.div
                initial="hidden"
                animate="visible"
                variants={itemVariants}
                className="group flex items-center justify-between bg-white px-6 py-4 rounded-2xl border border-gray-100 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-500/5 transition-all duration-300"
            >
                <div className="flex items-center flex-1 min-w-0 mr-8">
                    <div className={`h-10 w-10 shrink-0 rounded-xl flex items-center justify-center mr-4 shadow-sm ${isCompleted ? 'bg-emerald-50 text-emerald-600' : theme.bg + ' ' + theme.text}`}>
                        <Icon className="h-5 w-5" />
                    </div>

                    <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-3">
                            <h4 className={`text-[13px] font-black tracking-tight truncate ${isCompleted ? 'text-gray-400 line-through' : 'text-gray-900 group-hover:text-blue-600'}`}>
                                {item.title}
                            </h4>
                            <span className={`px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-[0.1em] border ${isCompleted ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-gray-50 text-gray-400 border-gray-100'}`}>
                                {item.clickupStatus || item.status}
                            </span>
                        </div>
                        <div className="flex items-center space-x-2 mt-1">
                            {item.description && (
                                <p className="text-[10px] text-gray-400 font-medium truncate max-w-[240px] italic">{item.description}</p>
                            )}
                            <p className="text-[9px] font-bold text-gray-300 uppercase tracking-widest whitespace-nowrap">
                                {(() => {
                                    try {
                                        return item.dueDate ? `Due: ${format(parseISO(item.dueDate), 'MMM dd')}` : `Ref: ${item.id?.slice(0, 5)}`;
                                    } catch { return 'No Date'; }
                                })()}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center space-x-8 shrink-0">
                    {/* Assignees */}
                    <div className="flex -space-x-1.5 overflow-hidden">
                        {item.assignees && item.assignees.length > 0 ? (
                            item.assignees.slice(0, 3).map((user, idx) => (
                                <div key={idx} className="h-6 w-6 rounded-full ring-2 ring-white bg-gray-100 text-[8px] font-black text-gray-500 flex items-center justify-center uppercase overflow-hidden shadow-sm" title={user.username}>
                                    {user.profilePicture ? <img src={user.profilePicture} alt={user.username} className="h-full w-full object-cover" /> : (user.username || 'U').charAt(0)}
                                </div>
                            ))
                        ) : (
                            <div className="h-6 w-6 rounded-full border border-dashed border-gray-200" />
                        )}
                    </div>

                    {/* Quick Launch */}
                    <div className="flex items-center space-x-2">
                        {item.clickupUrl && (
                            <a
                                href={item.clickupUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2.5 bg-gray-50 text-gray-400 hover:text-blue-600 hover:bg-white hover:shadow-md rounded-xl transition-all active:scale-90"
                                title="Open in ClickUp"
                            >
                                <ExternalLink size={14} />
                            </a>
                        )}
                        <div className={`w-1 h-6 rounded-full opacity-30 ${isCompleted ? 'bg-emerald-500' : 'bg-blue-500'}`} />
                    </div>
                </div>
            </motion.div>
        );
    }

    // Default Card Layout
    return (
        <motion.div
            initial="hidden"
            animate="visible"
            variants={itemVariants}
            className="group bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-xl hover:shadow-gray-200/40 transition-all duration-300 hover:-translate-y-1"
        >
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center flex-1">
                    <div className={`h-12 w-12 rounded-2xl flex items-center justify-center mr-4 shadow-inner transition-colors ${isCompleted ? 'bg-emerald-50 text-emerald-600' : theme.bg + ' ' + theme.text}`}>
                        <Icon className="h-6 w-6" />
                    </div>
                    <div>
                        <div className="flex items-center space-x-2">
                            <h4 className={`text-base font-black tracking-tight leading-tight transition-all cursor-default ${isCompleted ? 'text-gray-400 line-through' : 'text-gray-900 ' + theme.hover}`}>
                                {item.title}
                            </h4>
                            {item.priority && (
                                <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest border ${item.priority.toLowerCase() === 'urgent' ? 'bg-red-50 text-red-600 border-red-100' : item.priority.toLowerCase() === 'high' ? 'bg-amber-50 text-amber-600 border-amber-100' : theme.bg + ' ' + theme.text + ' ' + theme.border}`}>
                                    <AlertCircle className="w-2.5 h-2.5 mr-0.5" />
                                    {item.priority}
                                </span>
                            )}
                        </div>
                        <div className="flex items-center flex-wrap gap-2 mt-1.5">
                            {item.tags?.map(tag => (
                                <span key={tag} className="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-widest bg-gray-100 text-gray-500 border border-gray-200">
                                    {tag}
                                </span>
                            ))}
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                {(() => {
                                    try {
                                        if (item.dueDate) return `Due: ${format(parseISO(item.dueDate), 'MMM dd')}`;
                                        return `Ref: ${item.id ? item.id.slice(0, 5) : 'N/A'}`;
                                    } catch (e) {
                                        return `Ref: ${item.id ? item.id.slice(0, 5) : 'N/A'}`;
                                    }
                                })()} {item.clickupStatus ? `• ${item.clickupStatus}` : ''}
                            </p>
                        </div>
                    </div>
                </div>
                <div className="flex flex-col items-end space-y-2">
                    {item.assignees && item.assignees.length > 0 && (
                        <div className="flex -space-x-2 overflow-hidden mb-1">
                            {item.assignees.map((user, idx) => (
                                <div key={idx} className="flex items-center justify-center h-7 w-7 rounded-full ring-2 ring-white bg-gray-200 text-[9px] font-black text-gray-600 uppercase overflow-hidden shadow-sm leading-none" title={user.username}>
                                    {user.profilePicture ? <img src={user.profilePicture} alt={user.username} className="h-full w-full object-cover" /> : (user.username || 'U').charAt(0)}
                                </div>
                            ))}
                        </div>
                    )}
                    {item.clickupUrl && (
                        <a href={item.clickupUrl} target="_blank" rel="noopener noreferrer" className={`p-2 hover:bg-gray-50 rounded-lg transition-colors ${theme.text}`} title="View in ClickUp">
                            <ExternalLink className="h-4 w-4" />
                        </a>
                    )}
                </div>
            </div>
            {item.description && (
                <p className="text-[11px] text-gray-500 font-medium mb-4 truncate max-w-md">{item.description}</p>
            )}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="inline-flex items-center px-3 py-1.5 rounded-xl bg-gray-100 text-gray-700 text-[10px] font-black uppercase tracking-wider shadow-sm border border-gray-200">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-2 animate-pulse" />
                        {(() => {
                            const s = item.clickupStatus || item.status || '';
                            if (!s) return 'No status';
                            return s.charAt(0).toUpperCase() + s.slice(1);
                        })()}
                    </div>
                    <div className="text-[10px] font-black text-gray-400 flex items-center bg-gray-50 px-3 py-1.5 rounded-full">
                        <Calendar className="h-3 w-3 mr-1.5" />
                        {(() => {
                            try {
                                return item.createdAt ? format(parseISO(item.createdAt), 'MMM dd') : 'No date';
                            } catch (e) { return 'N/A'; }
                        })()}
                    </div>
                </div>
                <div className="h-1.5 w-full bg-gray-50 rounded-full overflow-hidden border border-gray-100 p-[1px] mt-4">
                    <motion.div
                        initial={{ width: 0 }}
                        animate={{
                            width: isCompleted ? '100%' :
                                ['Approved', 'Client Review', 'Scheduled'].includes(item.status) ? '75%' :
                                    ['In Progress', 'Changes', 'Review'].includes(item.status) ? '40%' : '10%'
                        }}
                        className={`h-full rounded-full transition-colors duration-500 bg-gradient-to-r ${isCompleted ? 'from-emerald-400 to-emerald-600' :
                            ['Approved', 'Client Review', 'Scheduled'].includes(item.status) ? 'from-purple-400 to-purple-600' :
                                theme.line
                            }`}
                    />
                </div>
            </div>
        </motion.div>
    );
};
