"use client";

import { usePeer } from "@/hooks/usePeer";
import { useSocket } from "@/hooks/useSocket";
import { DataConnection } from "peerjs";
import { useEffect, useRef, useState } from "react";

interface Message {
  text?: string;
  fromMe: boolean;
  fileUrl?: string;
  fileName?: string;
}

export default function Home() {
  const { peer, peerId } = usePeer();
  const socket = useSocket();
  const connections = useRef<DataConnection[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleData = (data: unknown) => {
    if (typeof data === "string") {
      setMessages((prev) => [...prev, { text: data, fromMe: false }]);
    } else if (typeof data === "object" && data !== null && "type" in data) {
      const d = data as {
        type: string;
        name: string;
        fileType: string;
        data: ArrayBuffer;
      };
      if (d.type === "file") {
        const blob = new Blob([d.data], { type: d.fileType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = d.name;
        a.click();
        URL.revokeObjectURL(url);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      if (e.target.files[0].size > 100 * 1024 * 1024) {
        alert("File too large, max 100MB");
        return;
      }
      setFile(e.target.files[0]);
    }
  };

  useEffect(() => {
    if (!socket.current || !peerId || !peer) return;
    socket.current.emit("join-room", { roomId: "123", peerId });

    socket.current.on("user-connected", ({ peerId: otherPeerId }) => {
      const conn = peer.connect(otherPeerId);
      connections.current.push(conn);
      conn.on("data", handleData);
    });

    peer.on("connection", (conn) => {
      connections.current.push(conn);
      conn.on("data", handleData);
    });
  }, [peerId]);

  const sendMessage = () => {
    if (!input.trim()) return;
    connections.current.forEach((conn) => conn.send(input));
    setMessages((prev) => [...prev, { text: input, fromMe: true }]);
    setInput("");
  };

  const sendFile = async () => {
    if (!file) return;
    const buffer = await file.arrayBuffer();
    connections.current.forEach((conn) =>
      conn.send({
        type: "file",
        name: file.name,
        fileType: file.type,
        data: buffer,
      }),
    );
    setFile(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") sendMessage();
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100dvh",
        background: "var(--color-background-tertiary)",
      }}
    >
      {/* header */}
      <div
        style={{
          padding: "14px 16px",
          borderBottom: "0.5px solid var(--color-border-tertiary)",
          background: "var(--color-background-primary)",
          display: "flex",
          alignItems: "center",
          gap: "10px",
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: "50%",
            background: "var(--color-background-info)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 13,
            fontWeight: 500,
            color: "var(--color-text-info)",
            flexShrink: 0,
          }}
        >
          P2
        </div>
        <div>
          <p
            style={{
              fontSize: 14,
              fontWeight: 500,
              color: "var(--color-text-primary)",
              margin: 0,
            }}
          >
            Room 123
          </p>
          <p
            style={{
              fontSize: 12,
              color: "var(--color-text-secondary)",
              margin: 0,
            }}
          >
            {peerId ? "Connected" : "Connecting..."}
          </p>
        </div>
      </div>

      {/* messages */}
      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "16px",
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        {messages.map((msg, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: msg.fromMe ? "flex-end" : "flex-start",
            }}
          >
            {msg.text && (
              <div
                style={{
                  maxWidth: "65%",
                  padding: "9px 13px",
                  fontSize: 14,
                  lineHeight: 1.5,
                  borderRadius: 18,
                  borderBottomRightRadius: msg.fromMe ? 4 : 18,
                  borderBottomLeftRadius: msg.fromMe ? 18 : 4,
                  background: msg.fromMe
                    ? "#0B93F6"
                    : "var(--color-background-primary)",
                  color: msg.fromMe ? "#fff" : "var(--color-text-primary)",
                  border: msg.fromMe
                    ? "none"
                    : "0.5px solid var(--color-border-tertiary)",
                }}
              >
                {msg.text}
              </div>
            )}
            <span
              style={{
                fontSize: 11,
                color: "var(--color-text-tertiary)",
                marginTop: 3,
                padding: "0 4px",
              }}
            >
              {msg.fromMe ? "You" : "Others"}
            </span>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* file indicator */}
      {file && (
        <div
          style={{
            padding: "6px 16px",
            fontSize: 12,
            color: "var(--color-text-secondary)",
            background: "var(--color-background-secondary)",
            borderTop: "0.5px solid var(--color-border-tertiary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span>📎 {file.name}</span>
          <button
            onClick={() => setFile(null)}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--color-text-secondary)",
              fontSize: 16,
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* input area */}
      <div
        style={{
          borderTop: "0.5px solid var(--color-border-tertiary)",
          padding: "10px 12px",
          display: "flex",
          alignItems: "center",
          gap: 8,
          background: "var(--color-background-primary)",
        }}
      >
        <label
          style={{
            width: 34,
            height: 34,
            borderRadius: "50%",
            background: "var(--color-background-secondary)",
            border: "0.5px solid var(--color-border-secondary)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: 18, color: "var(--color-text-secondary)" }}>
            +
          </span>
          <input
            type="file"
            style={{ display: "none" }}
            onChange={handleFileChange}
          />
        </label>

        {file ? (
          <button
            onClick={sendFile}
            style={{
              flex: 1,
              padding: "8px 14px",
              borderRadius: 20,
              background: "#0B93F6",
              color: "#fff",
              border: "none",
              cursor: "pointer",
              fontSize: 14,
            }}
          >
            Send {file.name}
          </button>
        ) : (
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="iMessage"
            style={{
              flex: 1,
              borderRadius: 20,
              padding: "8px 14px",
              fontSize: 14,
              border: "0.5px solid var(--color-border-secondary)",
              background: "var(--color-background-secondary)",
              color: "var(--color-text-primary)",
              outline: "none",
            }}
          />
        )}

        {!file && (
          <button
            onClick={sendMessage}
            disabled={!input.trim()}
            style={{
              width: 34,
              height: 34,
              borderRadius: "50%",
              background: input.trim()
                ? "#0B93F6"
                : "var(--color-background-tertiary)",
              border: "none",
              cursor: input.trim() ? "pointer" : "default",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <span
              style={{
                color: input.trim() ? "#fff" : "var(--color-text-tertiary)",
                fontSize: 16,
              }}
            >
              ↑
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
