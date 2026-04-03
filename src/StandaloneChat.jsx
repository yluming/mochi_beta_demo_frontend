import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Mic, ChevronLeft, MoreHorizontal, Smile, ThumbsUp, ThumbsDown, X, Check } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { api } from './services/api';
import './index.css';

const FeedbackModal = ({ isOpen, onClose, sessionId, messageId, type, onSubmitted }) => {
    const [selectedReasons, setSelectedReasons] = useState([]);
    const [comment, setComment] = useState('');
    const [showOther, setShowOther] = useState(false);

    const upReasons = ['情绪被接住了', '很有启发', '很治愈', '内容专业'];
    const downReasons = ['回答生硬', '过于讨好', '内容没有深度', '回复太长', '理解有误'];
    const currentReasons = type === 'up' ? upReasons : downReasons;

    const toggleReason = (reason) => {
        if (selectedReasons.includes(reason)) {
            setSelectedReasons(selectedReasons.filter(r => r !== reason));
        } else {
            setSelectedReasons([...selectedReasons, reason]);
        }
    };

    useEffect(() => {
        if (isOpen) {
            setSelectedReasons([]);
            setComment('');
            setShowOther(false);
        }
    }, [isOpen]);

    const handleSubmit = async () => {
        const feedback = {
            type,
            reasons: selectedReasons,
            comment: showOther ? comment : ''
        };
        await api.submitFeedback(sessionId, messageId, feedback);
        onSubmitted(messageId, feedback);
        onClose();
    };

    if (!isOpen) return null;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="feedback-modal-overlay"
            onClick={onClose}
        >
            <motion.div
                initial={{ y: 100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 100, opacity: 0 }}
                className="feedback-modal-content"
                onClick={e => e.stopPropagation()}
            >
                <div className="feedback-modal-header">
                    <div style={{ fontWeight: 600 }}>{type === 'up' ? '你为什么喜欢这个回复？' : '你为什么不喜欢这个回复？'}</div>
                    <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: '#9CA3AF' }}><X size={20} /></button>
                </div>

                <div className="feedback-reasons-grid">
                    {currentReasons.map(r => (
                        <button
                            key={r}
                            className={`reason-chip ${selectedReasons.includes(r) ? 'active' : ''}`}
                            onClick={() => toggleReason(r)}
                        >
                            {r}
                        </button>
                    ))}
                    <button
                        className={`reason-chip ${showOther ? 'active' : ''}`}
                        onClick={() => setShowOther(!showOther)}
                    >
                        其他
                    </button>
                </div>

                {showOther && (
                    <motion.textarea
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 80, opacity: 1 }}
                        placeholder="请告诉我们更多理由..."
                        value={comment}
                        onChange={e => setComment(e.target.value)}
                        className="feedback-textarea"
                    />
                )}

                <button className="feedback-submit-btn" onClick={handleSubmit}>
                    提交反馈
                </button>
            </motion.div>
        </motion.div>
    );
};

const SessionFeedbackModal = ({ isOpen, onClose, sessionId, onSubmitted }) => {
    const [comment, setComment] = useState('');

    useEffect(() => {
        if (isOpen) {
            setComment('');
        }
    }, [isOpen]);

    const handleSubmit = async () => {
        await api.submitSessionFeedback(sessionId, { comment });
        onSubmitted(comment);
    };

    if (!isOpen) return null;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="feedback-modal-overlay"
            onClick={onClose}
        >
            <motion.div
                initial={{ y: 100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 100, opacity: 0 }}
                className="feedback-modal-content"
                style={{ paddingBottom: '40px' }}
                onClick={e => e.stopPropagation()}
            >
                <div className="feedback-modal-header">
                    <div style={{ fontWeight: 600 }}>对这次谈话的评价</div>
                    <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: '#9CA3AF' }}><X size={20} /></button>
                </div>

                <div style={{ marginBottom: '20px' }}>
                    <textarea
                        placeholder="是否有惊喜？是否有感到不舒适？"
                        value={comment}
                        onChange={e => setComment(e.target.value)}
                        className="feedback-textarea"
                        style={{ height: '120px', fontSize: '15px' }}
                    />
                </div>

                <button className="feedback-submit-btn" onClick={handleSubmit}>
                    提交评价
                </button>
                <button
                    onClick={onClose}
                    style={{
                        width: '100%',
                        marginTop: '12px',
                        background: 'transparent',
                        border: 'none',
                        color: '#9CA3AF',
                        fontSize: '14px',
                        cursor: 'pointer'
                    }}
                >
                    跳过并结束
                </button>
            </motion.div>
        </motion.div>
    );
};

const VoiceRecordingWave = () => {
    return (
        <div className="voice-wave-container" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}>
            {[0, 1, 2].map((i) => (
                <motion.div
                    key={i}
                    className="voice-wave-circle"
                    initial={{ scale: 0.8, opacity: 0.5 }}
                    animate={{
                        scale: [1, 1.8],
                        opacity: [0.4, 0]
                    }}
                    transition={{
                        duration: 3,
                        repeat: Infinity,
                        delay: i * 1,
                        ease: "easeInOut"
                    }}
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: '#A78BFA33',
                        borderRadius: '50%'
                    }}
                />
            ))}
        </div>
    );
};

const StandaloneChat = () => {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [activeSession, setActiveSession] = useState(null);
    const [currentAiMsgId, setCurrentAiMsgId] = useState(null);
    const [allSessions, setAllSessions] = useState([]);
    const [loadedSessionCount, setLoadedSessionCount] = useState(0);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const [modalConfig, setModalConfig] = useState({ isOpen: false, type: 'up', messageId: null });
    const [sessionFeedbackConfig, setSessionFeedbackConfig] = useState({ isOpen: false, sessionId: null });
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [phoneNumber, setPhoneNumber] = useState('');
    const [isLoggingIn, setIsLoggingIn] = useState(false);
    const messagesEndRef = useRef(null);
    const isSendingRef = useRef(false);
    const isInitializedRef = useRef(false);
    const recognitionRef = useRef(null);
    const simIntervalRef = useRef(null);
    const isPrependingRef = useRef(false);
    const [hasMessageInSession, setHasMessageInSession] = useState(false);
    const scrollContainerRef = useRef(null);
    const textareaRef = useRef(null);

    // Initial Load & Auto-login
    useEffect(() => {
        const savedPhone = localStorage.getItem('last_phone_number');
        if (savedPhone) {
            setPhoneNumber(savedPhone);
        }

        const token = localStorage.getItem('auth_token');
        if (token && savedPhone) {
            // Attempt auto-login
            const autoLogin = async () => {
                try {
                    const sessions = await api.fetchChatHistory();
                    // Sort DESC by created_at
                    const sortedSessions = sessions.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
                    setAllSessions(sortedSessions);

                    if (sortedSessions.length > 0) {
                        // Find most relevant session: active one or the very latest
                        const activeIndex = sortedSessions.findIndex(s => !s.is_ended);
                        const initialSessionIndex = activeIndex !== -1 ? activeIndex : 0;
                        const initialSession = sortedSessions[initialSessionIndex];

                        setActiveSession(initialSession);
                        const initialMessages = formatSessionMessages(initialSession, sortedSessions.length - 1 - initialSessionIndex);
                        setMessages(initialMessages);
                        setLoadedSessionCount(1);
                        setHasMessageInSession(initialSession.messages && initialSession.messages.length > 0);
                        setIsLoggedIn(true);
                    } else {
                        setIsLoggedIn(true);
                        const newSession = await api.startNewSession();
                        setActiveSession(newSession);
                        setAllSessions([newSession]);
                        setMessages(formatSessionMessages(newSession, 0));
                        setLoadedSessionCount(1);
                    }
                } catch (err) {
                    console.error('Auto-login failed:', err);
                }
            };
            autoLogin();
        }
    }, []);

    const formatSessionMessages = (s, idx) => {
        const msgs = [];
        msgs.push({
            id: `divider-start-${s.id}`,
            type: 'divider',
            content: `对话 ${idx + 1} 开启于 ${new Date(s.created_at).toLocaleTimeString()}`
        });
        if (s.messages) {
            msgs.push(...s.messages.map(m => ({ ...m, id: m.id.toString() })));
        }
        if (s.is_ended && s.ended_at) {
            msgs.push({
                id: `divider-end-${s.id}`,
                type: 'divider',
                content: `对话于 ${new Date(s.ended_at).toLocaleTimeString()} 结束`,
                is_ended_marker: true
            });
        }
        return msgs;
    };

    const loadMoreHistory = async () => {
        if (isLoadingMore || loadedSessionCount >= allSessions.length) return;

        setIsLoadingMore(true);
        isPrependingRef.current = true; // Prevent auto-scroll to bottom

        const nextIndex = loadedSessionCount;
        if (nextIndex < allSessions.length) {
            const nextSession = allSessions[nextIndex];
            const newMsgs = formatSessionMessages(nextSession, allSessions.length - 1 - nextIndex);

            // Capture height before update
            const oldScrollHeight = scrollContainerRef.current?.scrollHeight || 0;

            setMessages(prev => [...newMsgs, ...prev]);
            setLoadedSessionCount(prev => prev + 1);

            // Adjust scroll position after render
            requestAnimationFrame(() => {
                if (scrollContainerRef.current) {
                    const newScrollHeight = scrollContainerRef.current.scrollHeight;
                    scrollContainerRef.current.scrollTop = newScrollHeight - oldScrollHeight;
                }
            });
        }
        setIsLoadingMore(false);
    };

    const handleScroll = (e) => {
        if (e.target.scrollTop === 0 && loadedSessionCount < allSessions.length && !isLoadingMore) {
            loadMoreHistory();
        }
    };

    // Auto Scroll
    useEffect(() => {
        if (isPrependingRef.current) {
            // Note: handleScroll handles the position adjustment for prepended history
            isPrependingRef.current = false;
            return;
        }
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTyping]);

    // Speech Recognition Setup
    useEffect(() => {
        if (!isLoggedIn) return;

        console.log('[Voice] Initializing Speech Recognition...');
        if (!window.isSecureContext) {
            console.error('[Voice] Not in a secure context (HTTPS/Localhost). Speech Recognition may be disabled.');
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            console.log('[Voice] SpeechRecognition API found.');
            const recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = 'zh-CN';

            recognition.onstart = () => {
                console.log('[Voice] Recognition started (onstart event)');
            };

            recognition.onresult = (event) => {
                let interimTranscript = '';
                let finalTranscript = '';

                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript;
                    } else {
                        interimTranscript += event.results[i][0].transcript;
                    }
                }

                if (finalTranscript) {
                    setInput(prev => prev + finalTranscript);
                }
            };

            recognition.onerror = (event) => {
                console.error('[Voice] Speech recognition error event:', event.error, event.message);
                // Extra info for specific errors
                if (event.error === 'not-allowed') {
                    console.error('[Voice] Permission denied by user or browser.');
                } else if (event.error === 'service-not-allowed') {
                    console.error('[Voice] Speech service not allowed (often happens on non-HTTPS or specific browser builds)');
                }
                setIsRecording(false);
            };

            recognition.onend = () => {
                console.log('[Voice] Recognition ended (onend event)');
                setIsRecording(false);
            };

            recognitionRef.current = recognition;
        } else {
            console.warn('[Voice] SpeechRecognition API NOT supported in this browser.');
        }
    }, [isLoggedIn]);

    const startRecording = () => {
        console.log('[Voice] attempt to start recording...');
        if (recognitionRef.current) {
            try {
                recognitionRef.current.start();
                setIsRecording(true);
            } catch (err) {
                console.error('[Voice] Exception during recognition.start():', err);
                setIsRecording(false);
                if (err.name === 'InvalidStateError') {
                    console.warn('[Voice] Recognition already started or in invalid state.');
                }
            }
        } else {
            console.warn('[Voice] No recognition object found, using fallback simulation.');
            // Fallback for demo: Incremental typing
            setIsRecording(true);
            const textToType = "（语音转文字模拟：今天也是充满惊喜的一天，很高兴能陪你聊天）";
            let i = 0;
            if (simIntervalRef.current) clearInterval(simIntervalRef.current);
            simIntervalRef.current = setInterval(() => {
                if (i < textToType.length) {
                    setInput(prev => prev + textToType[i]);
                    i++;
                } else {
                    clearInterval(simIntervalRef.current);
                    simIntervalRef.current = null;
                    setIsRecording(false);
                }
            }, 100);
        }
    };

    const stopRecording = () => {
        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }
        if (simIntervalRef.current) {
            clearInterval(simIntervalRef.current);
            simIntervalRef.current = null;
        }
        setIsRecording(false);
    };

    const toggleRecording = () => {
        if (isRecording) {
            stopRecording();
        } else {
            startRecording();
        }
    };

    const handleStartDeepChat = async () => {
        if (!activeSession) return;

        try {
            await api.updateSessionMode(activeSession.id, '[DEEP]');
        } catch (err) {
            console.error('Failed to sync deep mode to server:', err);
        }

        setActiveSession(prev => prev ? {
            ...prev,
            metadata: {
                ...(prev.metadata || {}),
                mode: '[DEEP]'
            }
        } : prev);
        setMessages(prev => [
            ...prev,
            {
                id: `divider-deep-${Date.now()}`,
                type: 'divider',
                content: `已进入深度会话模式`
            }
        ]);
    };

    const adjustTextareaHeight = () => {
        const textarea = textareaRef.current;
        if (textarea) {
            textarea.style.height = 'auto';
            const newHeight = Math.min(textarea.scrollHeight, 100); // 100px is roughly 3-4 lines
            textarea.style.height = `${newHeight}px`;
        }
    };

    useEffect(() => {
        adjustTextareaHeight();
    }, [input]);

    const handleSend = async () => {
        if (!input.trim() || isSendingRef.current || !activeSession) return;

        let sessionToUse = activeSession;

        // Auto-start new session if the current one is ended
        if (sessionToUse.is_ended) {
            setIsTyping(true);
            try {
                const newSession = await api.startNewSession();
                sessionToUse = newSession;
                setActiveSession(newSession);
                setHasMessageInSession(false);
                setMessages(prev => [
                    ...prev,
                    {
                        id: `divider-start-${newSession.id}`,
                        type: 'divider',
                        content: `新对话开启于 ${new Date().toLocaleTimeString()}`
                    }
                ]);
            } catch (err) {
                console.error('Failed to start new session:', err);
                setIsTyping(false);
                return;
            }
        }

        isSendingRef.current = true;
        const text = input.trim();
        setInput('');
        setTimeout(adjustTextareaHeight, 0); // Need timeout to wait for React state to cycle if using it this way, or just call it after the next cycle. Actually useEffect handles it.

        // Add user message locally
        const userMsg = {
            id: `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            type: 'user',
            content: text,
            created_at: new Date().toISOString()
        };

        setMessages(prev => [...prev, userMsg]);
        setIsTyping(true);
        setCurrentAiMsgId(null);
        setHasMessageInSession(true);

        try {
            const forceMode = sessionToUse?.metadata?.mode === '[DEEP]' ? '[DEEP]' : null;
            const stream = api.sendMessageStream(sessionToUse.id, text, forceMode);
            let aiMsgAdded = false;
            let pendingMsgId = null;

            for await (const chunk of stream) {
                // Capture the msgId from first frame (which may be empty)
                if (!pendingMsgId && chunk.msgId) {
                    pendingMsgId = chunk.msgId;
                    setCurrentAiMsgId(chunk.msgId);
                }
                // Only create bubble once we have actual content
                if (!aiMsgAdded && chunk.chunk) {
                    const initialAiMsg = {
                        id: pendingMsgId,
                        type: 'ai',
                        content: chunk.chunk,
                        created_at: new Date().toISOString()
                    };
                    setMessages(prev => [...prev, initialAiMsg]);
                    aiMsgAdded = true;
                } else if (aiMsgAdded && chunk.fullContent) {
                    setMessages(prev => prev.map(m =>
                        m.id === pendingMsgId ? { ...m, content: chunk.fullContent } : m
                    ));
                }
            }
        } catch (err) {
            console.error('Failed to send message:', err);
        } finally {
            setIsTyping(false);
            setCurrentAiMsgId(null);
            isSendingRef.current = false;
        }
    };

    const handleFeedback = (messageId, type) => {
        setModalConfig({ isOpen: true, type, messageId });
    };

    const onFeedbackSubmitted = (messageId, feedback) => {
        setMessages(prev => prev.map(m =>
            m.id === messageId ? { ...m, feedback } : m
        ));
    };

    const onSessionFeedbackSubmitted = () => {
        setSessionFeedbackConfig(prev => ({ ...prev, isOpen: false }));
        finalizeEndSession();
    };

    const handleEndSession = async () => {
        if (!activeSession || activeSession.is_ended) return;
        setSessionFeedbackConfig({ isOpen: true, sessionId: activeSession.id });
    };

    const handleLogin = async () => {
        if (phoneNumber.length < 11) {
            alert('请输入有效的手机号');
            return;
        }
        setIsLoggingIn(true);
        try {
            // 调用真正的登录接口
            await api.login(phoneNumber);

            // 初始化聊天数据
            const sessions = await api.fetchChatHistory();
            const sortedSessions = sessions.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
            setAllSessions(sortedSessions);

            if (sortedSessions.length > 0) {
                const activeIndex = sortedSessions.findIndex(s => !s.is_ended);
                const initialSessionIndex = activeIndex !== -1 ? activeIndex : 0;
                const initialSession = sortedSessions[initialSessionIndex];

                setActiveSession(initialSession);
                setMessages(formatSessionMessages(initialSession, sortedSessions.length - 1 - initialSessionIndex));
                setHasMessageInSession(initialSession.messages && initialSession.messages.length > 0);
                setLoadedSessionCount(1);
            } else {
                const newSession = await api.startNewSession();
                setActiveSession(newSession);
                setAllSessions([newSession]);
                setMessages(formatSessionMessages(newSession, 0));
                setLoadedSessionCount(1);
            }

            setIsLoggedIn(true);
        } catch (err) {
            console.error('Login error:', err);
            alert('登录失败，请检查连接');
        } finally {
            setIsLoggingIn(false);
        }
    };

    if (!isLoggedIn) {
        return (
            <div className="standalone-chat-container" style={{ background: 'var(--grad-header)' }}>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '80px 32px' }}>
                    <motion.div
                        animate={{
                            y: [0, -10, 0],
                        }}
                        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                        style={{ fontSize: '72px', marginBottom: '40px' }}
                    >
                        ☁️
                    </motion.div>

                    <h1 className="onboarding-title">你好，Mochi</h1>
                    <p className="onboarding-desc">在这，放下一整天的情绪</p>

                    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        <div style={{ position: 'relative' }}>
                            <div style={{
                                position: 'absolute', left: '20px', top: '50%', transform: 'translateY(-50%)',
                                color: '#9CA3AF', fontSize: '15px', zIndex: 1
                            }}>+86</div>
                            <input
                                type="tel"
                                placeholder="输入手机号"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value)}
                                className="login-input"
                            />
                        </div>

                        <button
                            onClick={handleLogin}
                            disabled={isLoggingIn}
                            className="login-button"
                        >
                            {isLoggingIn ? '正在开启...' : '开启旅程'}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const finalizeEndSession = async () => {
        if (!activeSession || activeSession.is_ended) return;
        setIsTyping(true);
        try {
            const endedSession = await api.endSession(activeSession.id);
            setActiveSession(endedSession);
            setHasMessageInSession(false);
            setMessages(prev => [
                ...prev,
                {
                    id: `divider-end-${activeSession.id}`,
                    type: 'divider',
                    content: `对话于 ${new Date().toLocaleTimeString()} 结束`,
                    is_ended_marker: true
                }
            ]);
        } catch (err) {
            console.error('Failed to end session:', err);
        } finally {
            setIsTyping(false);
        }
    };

    return (
        <div className="standalone-chat-container">
            {/* ... header and messages ... */}
            <div className="chat-banner">
                <button className="back-btn" style={{ background: 'transparent', border: 'none', color: '#9CA3AF' }}>
                    <ChevronLeft size={24} />
                </button>
                <div style={{ flex: 1, textAlign: 'center' }}>
                    <div style={{ fontSize: '16px', fontWeight: 600 }}>与 Mochi 对话中</div>
                    <div style={{ fontSize: '11px', color: '#9CA3AF' }}>实时回复已开启</div>
                </div>
                <button style={{ background: 'transparent', border: 'none', color: '#9CA3AF' }}>
                    <MoreHorizontal size={24} />
                </button>
            </div>

            <div className="chat-messages" onScroll={handleScroll} ref={scrollContainerRef}>
                <AnimatePresence initial={false}>
                    {messages.map((msg) => (
                        <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: msg.type === 'user' ? 'flex-end' : (msg.type === 'divider' ? 'center' : 'flex-start') }}>
                            {msg.type === 'divider' ? (
                                <motion.div
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className={`session-divider ${msg.is_ended_marker ? 'ended' : ''}`}
                                >
                                    {msg.content}
                                </motion.div>
                            ) : (
                                <>
                                    <motion.div
                                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        className={`chat-bubble ${msg.type}`}
                                    >
                                        {msg.type === 'ai' ? (
                                            <ReactMarkdown>{msg.content.replace('<询问切换>', '').trim()}</ReactMarkdown>
                                        ) : (
                                            msg.content.trim()
                                        )}
                                    </motion.div>
                                    {msg.type === 'ai' && msg.id !== currentAiMsgId && (
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            className="message-feedback-icons"
                                        >
                                            <button
                                                className={`feedback-btn ${msg.feedback?.type === 'up' ? 'active-up' : ''}`}
                                                onClick={() => handleFeedback(msg.id, 'up')}
                                            >
                                                <ThumbsUp size={14} />
                                            </button>
                                            <button
                                                className={`feedback-btn ${msg.feedback?.type === 'down' ? 'active-down' : ''}`}
                                                onClick={() => handleFeedback(msg.id, 'down')}
                                            >
                                                <ThumbsDown size={14} />
                                            </button>
                                            {msg.feedback && <span className="feedback-done-tag"><Check size={10} /> 已反馈</span>}
                                        </motion.div>
                                    )}
                                </>
                            )}
                        </div>
                    ))}
                    {isTyping && !messages.some(m => m.id === currentAiMsgId && m.content.length > 0) && (
                        <motion.div
                            key="typing-indicator"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="typing-indicator"
                        >
                            <div className="dot" style={{ animationDelay: '0s' }} />
                            <div className="dot" style={{ animationDelay: '0.2s' }} />
                            <div className="dot" style={{ animationDelay: '0.4s' }} />
                        </motion.div>
                    )}
                </AnimatePresence>
                <div ref={messagesEndRef} />
            </div>

            <div className="chat-input-area">
                <div style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center', paddingLeft: '16px', marginBottom: '12px', height: '30px', gap: '8px' }}>
                    {/* 深度聊聊 - 一次性可见 */}
                    <AnimatePresence>
                        {activeSession && !activeSession.is_ended && hasMessageInSession && activeSession.metadata?.mode !== '[DEEP]' && (
                            <motion.button
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 10 }}
                                onClick={handleStartDeepChat}
                                style={{
                                    fontSize: '12px',
                                    fontWeight: 400,
                                    color: '#6B7280',
                                    background: '#E5E7EB',
                                    border: 'none',
                                    padding: '6px 16px',
                                    borderRadius: '20px',
                                    cursor: 'pointer',
                                    transition: 'all 0.3s ease',
                                    flexShrink: 0
                                }}
                            >
                                深度聊聊
                            </motion.button>
                        )}
                    </AnimatePresence>
                    {/* 先聊到这儿 - only after user sends first message */}
                    <AnimatePresence>
                        {activeSession && !activeSession.is_ended && hasMessageInSession && (
                            <motion.button
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 10 }}
                                onClick={handleEndSession}
                                style={{
                                    fontSize: '12px',
                                    color: '#9CA3AF',
                                    background: '#F3F4F6',
                                    border: 'none',
                                    padding: '6px 16px',
                                    borderRadius: '20px',
                                    cursor: 'pointer',
                                    flexShrink: 0
                                }}
                            >
                                先聊到这儿
                            </motion.button>
                        )}
                    </AnimatePresence>
                </div>
                <div className="chat-input-container" style={{ overflow: 'visible', alignItems: 'flex-end', padding: '10px 10px 10px 16px' }}>
                    <div style={{ position: 'relative', width: '20px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: '4px' }}>
                        <AnimatePresence>
                            {isRecording && <VoiceRecordingWave />}
                        </AnimatePresence>
                        <button
                            onClick={toggleRecording}
                            style={{
                                background: 'transparent',
                                border: 'none',
                                padding: 0,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                position: 'relative',
                                zIndex: 10
                            }}
                        >
                            <motion.div
                                animate={isRecording ? {
                                    opacity: [1, 0.6, 1],
                                    scale: [1, 1.1, 1],
                                    color: '#A78BFA'
                                } : {
                                    opacity: 1,
                                    scale: 1,
                                    color: '#9CA3AF'
                                }}
                                transition={isRecording ? {
                                    repeat: Infinity,
                                    duration: 2.5,
                                    ease: "easeInOut"
                                } : {}}
                                style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                                <Mic size={20} />
                            </motion.div>
                        </button>
                    </div>
                    <textarea
                        ref={textareaRef}
                        rows={1}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSend();
                            }
                        }}
                        placeholder={isRecording ? "正在听..." : "想对 Mochi 说点什么？"}
                        disabled={isTyping}
                        style={{
                            flex: 1,
                            border: 'none',
                            background: 'transparent',
                            outline: 'none',
                            fontSize: '14px',
                            marginLeft: '12px',
                            resize: 'none',
                            maxHeight: '100px', // Roughly 3 lines with scroll
                            padding: '8px 0',
                            lineHeight: '20px',
                            overflowY: 'auto',
                            fontFamily: 'inherit'
                        }}
                    />
                    <div style={{ height: '36px', display: 'flex', alignItems: 'center' }}>
                        <button
                            className="send-button"
                            onClick={handleSend}
                            disabled={!input.trim() || isTyping || isRecording}
                        >
                            <Send size={18} />
                        </button>
                    </div>
                </div>
            </div>

            <FeedbackModal
                isOpen={modalConfig.isOpen}
                onClose={() => setModalConfig({ ...modalConfig, isOpen: false })}
                sessionId={activeSession?.id}
                messageId={modalConfig.messageId}
                type={modalConfig.type}
                onSubmitted={onFeedbackSubmitted}
            />

            <SessionFeedbackModal
                isOpen={sessionFeedbackConfig.isOpen}
                onClose={() => {
                    setSessionFeedbackConfig({ ...sessionFeedbackConfig, isOpen: false });
                    finalizeEndSession();
                }}
                sessionId={sessionFeedbackConfig.sessionId}
                onSubmitted={onSessionFeedbackSubmitted}
            />
        </div>
    );
};

export default StandaloneChat;
