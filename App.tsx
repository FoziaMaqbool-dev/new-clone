
import React, { useState, useEffect, useCallback } from 'react';
import type { Chat } from '@google/genai';
import { Sidebar } from './components/Sidebar';
import { ChatWindow } from './components/ChatWindow';
import { ChatInput } from './components/ChatInput';
import { Message, Role } from './types';
import { createChatSession } from './services/geminiService';

const App: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [chat, setChat] = useState<Chat | null>(null);

  const initializeChat = useCallback(() => {
    try {
      const newChat = createChatSession();
      setChat(newChat);
      setMessages([]);
    } catch (error) {
      console.error("Failed to initialize chat session:", error);
      // You could display an error message to the user here
    }
  }, []);
  
  useEffect(() => {
    initializeChat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSendMessage = async (userMessage: string) => {
    if (!chat || isLoading) return;

    setIsLoading(true);

    const userMsg: Message = { role: Role.USER, content: userMessage };
    setMessages(prev => [...prev, userMsg]);

    const modelPlaceholderMsg: Message = { role: Role.MODEL, content: "" };
    setMessages(prev => [...prev, modelPlaceholderMsg]);

    try {
      const stream = await chat.sendMessageStream({ message: userMessage });
      
      let fullResponse = "";
      for await (const chunk of stream) {
        const chunkText = chunk.text;
        fullResponse += chunkText;
        setMessages(prev => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1].content = fullResponse;
          return newMessages;
        });
      }

    } catch (error) {
      console.error("Error sending message:", error);
      const errorMsg: Message = { role: Role.MODEL, content: "Sorry, I encountered an error. Please try again." };
       setMessages(prev => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1] = errorMsg;
          return newMessages;
        });
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = () => {
      if (!isLoading) {
          initializeChat();
      }
  };

  return (
    <div className="flex h-screen bg-zinc-900 text-white">
      <Sidebar onNewChat={handleNewChat} isStreaming={isLoading} />
      <div className="flex flex-1 flex-col">
        <main className="flex-1 flex flex-col overflow-hidden">
          <ChatWindow messages={messages} isStreaming={isLoading} />
          <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />
        </main>
      </div>
    </div>
  );
};

export default App;
