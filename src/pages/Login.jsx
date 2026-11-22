import React, { useState } from "react";
import {
  Form,
  Input,
  Button,
  Checkbox,

  Alert,

} from "antd";
import { UserOutlined, LockOutlined, BookOutlined, SoundOutlined, ReadOutlined, BarChartOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { authService } from "../services";
import "./Login.css";



const Login = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [remember, setRemember] = useState(true);
  const navigate = useNavigate();

  const onFinish = async (values) => {
    setLoading(true);
    setError("");

    try {
      const response = await authService.login(values.email, values.password);
      if (response.token) {
        // Kiểm tra role chỉ cho phép ADMIN
        if (response.user?.role !== "ADMIN") {
          setError(
            "Bạn không có quyền truy cập trang quản trị. Chỉ dành cho ADMIN."
          );
          return;
        }
        for (const previous of [localStorage, sessionStorage]) { previous.removeItem('adminToken'); previous.removeItem('adminUser'); }
        const storage = remember ? localStorage : sessionStorage;
        storage.setItem("adminToken", response.token);
        if (response.user) {
          storage.setItem("adminUser", JSON.stringify(response.user));
        }
        navigate("/");
      } else {
        setError("Email hoặc mật khẩu không đúng");
      }
    } catch (err) {
      if (!err.response) {
          setError("Không kết nối được máy chủ. Kiểm tra backend đang chạy ở cổng 3000.");
      } else if (err.response.status === 401) {
        setError("Email hoặc mật khẩu không đúng");
      } else {
        setError(err.response?.data?.error || "Không thể đăng nhập lúc này. Vui lòng thử lại.");
      }
    } finally {
      setLoading(false);
    }
  };

  return <main className="admin-login">
    <aside className="admin-login-story">
      <div className="admin-login-brand"><BookOutlined aria-hidden="true" /><span>TOEIC</span></div>
      <div className="login-story-content"><h2>Một không gian.<br />Toàn bộ việc quản lý.</h2><p>Quản lý nội dung luyện thi và theo dõi việc học trong cùng một hệ thống.</p><div className="login-story-links"><span><SoundOutlined /> Ngân hàng Listening & Reading</span><span><ReadOutlined /> Đề luyện thi theo từng Part</span><span><BarChartOutlined /> Báo cáo kết quả học tập</span></div></div>
      <footer>TOEIC Learning · Không gian quản trị</footer>
    </aside>
    <div className="admin-login-form-area"><section className="admin-login-card" aria-labelledby="login-title">
      <div className="admin-login-brand"><BookOutlined aria-hidden="true" /><span>TOEIC</span></div>
      <h1 id="login-title">Đăng nhập quản trị</h1>
      <p className="admin-login-description">Nhập tài khoản quản trị viên của bạn.</p>
      {error && <Alert message={error} type="error" showIcon closable onClose={() => setError('')} />}
      <Form name="login" layout="vertical" size="large" onFinish={onFinish}>
        <Form.Item name="email" label="Email quản trị" rules={[{ required: true, message: 'Vui lòng nhập email.' }, { type: 'email', message: 'Email không hợp lệ.' }]}><Input prefix={<UserOutlined />} placeholder="admin@example.com" autoComplete="username" /></Form.Item>
        <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, message: 'Vui lòng nhập mật khẩu.' }]}><Input.Password prefix={<LockOutlined />} placeholder="Nhập mật khẩu của bạn" autoComplete="current-password" /></Form.Item>
        <Form.Item><Checkbox checked={remember} onChange={e => setRemember(e.target.checked)}>Ghi nhớ đăng nhập</Checkbox></Form.Item>
        <Button type="primary" htmlType="submit" loading={loading} block>Đăng nhập</Button>
      </Form>
      <p className="login-form-note">Sử dụng tài khoản quản trị viên được cấp để truy cập hệ thống.</p>
    </section></div>
  </main>;
};
export default Login;
