import { useState, useEffect } from 'react';
import {
  Layout, Card, Button, Form, Input, Select, DatePicker, Modal, Table, Tag, Space,
  Typography, message, Tabs, Row, Col, Statistic, Popconfirm
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined, CheckCircleOutlined,
  CloseCircleOutlined, BarChartOutlined, LogoutOutlined, SearchOutlined
} from '@ant-design/icons';
import api from '../config/axios';
import { useAuth } from '../context/AuthContext';
import dayjs from 'dayjs';

const { Header, Content } = Layout;
const { Title, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState({});
  const [lostItems, setLostItems] = useState([]);
  const [foundItems, setFoundItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [itemType, setItemType] = useState('found');
  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [form] = Form.useForm();
  const [editForm] = Form.useForm();

  useEffect(() => {
    fetchStats();
    fetchLostItems();
    fetchFoundItems();
  }, []);

  useEffect(() => {
    fetchFoundItems();
    fetchLostItems();
  }, [searchText, categoryFilter, statusFilter]);

  const fetchStats = async () => {
    try {
      const response = await api.get('/admin/stats');
      setStats(response.data);
    } catch (error) {
      message.error('Failed to fetch statistics');
    }
  };

  const fetchLostItems = async () => {
    try {
      const params = {};
      if (searchText) params.search = searchText;
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter) params.status = statusFilter;
      
      const response = await api.get('/admin/lost-items', { params });
      setLostItems(response.data);
    } catch (error) {
      message.error('Failed to fetch lost items');
    }
  };

  const fetchFoundItems = async () => {
    try {
      const params = {};
      if (searchText) params.search = searchText;
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter) params.status = statusFilter;
      
      const response = await api.get('/admin/found-items', { params });
      setFoundItems(response.data);
    } catch (error) {
      message.error('Failed to fetch found items');
    }
  };

  const handleCreateFoundItem = async (values) => {
    setLoading(true);
    try {
      await api.post('/admin/found-items', {
        ...values,
        date: values.date.format('YYYY-MM-DD')
      });
      message.success('Found item created successfully!');
      form.resetFields();
      setModalVisible(false);
      fetchFoundItems();
      fetchStats();
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to create item');
    } finally {
      setLoading(false);
    }
  };

  const handleEditItem = (item, type) => {
    setEditingItem(item);
    setItemType(type);
    editForm.setFieldsValue({
      ...item,
      date: dayjs(item.date)
    });
    setEditModalVisible(true);
  };

  const handleUpdateItem = async (values) => {
    setLoading(true);
    try {
      const endpoint = itemType === 'found' 
        ? `/admin/found-items/${editingItem._id}`
        : `/admin/lost-items/${editingItem._id}`;
      
      await api.put(endpoint, {
        ...values,
        date: values.date.format('YYYY-MM-DD')
      });
      message.success('Item updated successfully!');
      setEditModalVisible(false);
      setEditingItem(null);
      fetchFoundItems();
      fetchLostItems();
      fetchStats();
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to update item');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteItem = async (itemId, type) => {
    try {
      const endpoint = type === 'found'
        ? `/admin/found-items/${itemId}`
        : `/admin/lost-items/${itemId}`;
      
      await api.delete(endpoint);
      message.success('Item deleted successfully!');
      fetchFoundItems();
      fetchLostItems();
      fetchStats();
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to delete item');
    }
  };

  const handleApproveClaim = async (itemId, requestId) => {
    try {
      await api.post(`/admin/found-items/${itemId}/approve-claim/${requestId}`);
      message.success('Claim approved successfully!');
      fetchFoundItems();
      fetchStats();
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to approve claim');
    }
  };

  const handleRejectClaim = async (itemId, requestId) => {
    try {
      await api.post(`/admin/found-items/${itemId}/reject-claim/${requestId}`);
      message.success('Claim rejected');
      fetchFoundItems();
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to reject claim');
    }
  };

  const lostItemsColumns = [
    {
      title: 'Item Name',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      render: (category) => <Tag color="blue">{category}</Tag>
    },
    {
      title: 'Location',
      dataIndex: 'location',
      key: 'location',
    },
    {
      title: 'Date',
      dataIndex: 'date',
      key: 'date',
      render: (date) => dayjs(date).format('MMM DD, YYYY')
    },
    {
      title: 'Reported By',
      dataIndex: 'reportedBy',
      key: 'reportedBy',
      render: (user) => user?.name || 'N/A'
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const colors = { pending: 'orange', found: 'green', claimed: 'blue' };
        return <Tag color={colors[status]}>{status.toUpperCase()}</Tag>;
      }
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button
            icon={<EditOutlined />}
            onClick={() => handleEditItem(record, 'lost')}
            size="small"
          />
          <Popconfirm
            title="Delete this item?"
            onConfirm={() => handleDeleteItem(record._id, 'lost')}
          >
            <Button icon={<DeleteOutlined />} danger size="small" />
          </Popconfirm>
        </Space>
      )
    },
  ];

  const foundItemsColumns = [
    {
      title: 'Item Name',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      render: (category) => <Tag color="green">{category}</Tag>
    },
    {
      title: 'Location',
      dataIndex: 'location',
      key: 'location',
    },
    {
      title: 'Date Found',
      dataIndex: 'date',
      key: 'date',
      render: (date) => dayjs(date).format('MMM DD, YYYY')
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={status === 'available' ? 'green' : 'blue'}>
          {status.toUpperCase()}
        </Tag>
      )
    },
    {
      title: 'Claim Requests',
      key: 'claims',
      render: (_, record) => (
        <Tag color="orange">
          {record.claimRequests?.filter(r => r.status === 'pending').length || 0} pending
        </Tag>
      )
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space>
          <Button
            icon={<EditOutlined />}
            onClick={() => handleEditItem(record, 'found')}
            size="small"
          />
          <Popconfirm
            title="Delete this item?"
            onConfirm={() => handleDeleteItem(record._id, 'found')}
          >
            <Button icon={<DeleteOutlined />} danger size="small" />
          </Popconfirm>
        </Space>
      )
    },
  ];

  const tabItems = [
    {
      key: 'found',
      label: 'Found Items',
      children: (
        <div>
          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col xs={24} sm={8} md={8}>
              <Input
                placeholder="Search items..."
                prefix={<SearchOutlined />}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                allowClear
              />
            </Col>
            <Col xs={24} sm={8} md={8}>
              <Select
                placeholder="Filter by category"
                style={{ width: '100%' }}
                value={categoryFilter}
                onChange={setCategoryFilter}
                allowClear
              >
                <Option value="Electronics">Electronics</Option>
                <Option value="Clothing">Clothing</Option>
                <Option value="Books">Books</Option>
                <Option value="Accessories">Accessories</Option>
                <Option value="Documents">Documents</Option>
                <Option value="Other">Other</Option>
              </Select>
            </Col>
            <Col xs={24} sm={8} md={8}>
              <Select
                placeholder="Filter by status"
                style={{ width: '100%' }}
                value={statusFilter}
                onChange={setStatusFilter}
                allowClear
              >
                <Option value="available">Available</Option>
                <Option value="claimed">Claimed</Option>
              </Select>
            </Col>
          </Row>
          <Table
            columns={foundItemsColumns}
            dataSource={foundItems}
            rowKey="_id"
            pagination={{ pageSize: 10 }}
            expandable={{
              expandedRowRender: (record) => {
                const pendingClaims = record.claimRequests?.filter(r => r.status === 'pending') || [];
                if (pendingClaims.length === 0) {
                  return <Text type="secondary">No pending claim requests</Text>;
                }
                return (
                  <div>
                    <Title level={5}>Pending Claim Requests:</Title>
                    {pendingClaims.map((claim, idx) => (
                      <Card key={idx} size="small" style={{ marginBottom: 8 }}>
                        <Space direction="vertical" style={{ width: '100%' }}>
                          <div>
                            <Text strong>User: </Text>
                            <Text>{claim.user?.name} ({claim.user?.email})</Text>
                          </div>
                          <div>
                            <Text strong>Requested: </Text>
                            <Text>{dayjs(claim.requestedAt).format('MMM DD, YYYY HH:mm')}</Text>
                          </div>
                          <Space>
                            <Button
                              type="primary"
                              icon={<CheckCircleOutlined />}
                              onClick={() => handleApproveClaim(record._id, claim._id)}
                              size="small"
                            >
                              Approve
                            </Button>
                            <Button
                              danger
                              icon={<CloseCircleOutlined />}
                              onClick={() => handleRejectClaim(record._id, claim._id)}
                              size="small"
                            >
                              Reject
                            </Button>
                          </Space>
                        </Space>
                      </Card>
                    ))}
                  </div>
                );
              },
              rowExpandable: (record) => (record.claimRequests?.filter(r => r.status === 'pending').length || 0) > 0
            }}
          />
        </div>
      )
    },
    {
      key: 'lost',
      label: 'Lost Items',
      children: (
        <Table
          columns={lostItemsColumns}
          dataSource={lostItems}
          rowKey="_id"
          pagination={{ pageSize: 10 }}
        />
      )
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{
        background: '#fff',
        padding: '0 24px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
      }}>
        <Title level={4} style={{ margin: 0, color: '#1890ff' }}>
          Admin Dashboard
        </Title>
        <Space>
          <Text>Welcome, {user?.name}</Text>
          <Button icon={<LogoutOutlined />} onClick={logout}>Logout</Button>
        </Space>
      </Header>
      <Content style={{ padding: '24px', background: '#f0f2f5' }}>
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="Total Lost Items"
                value={stats.totalLost || 0}
                prefix={<BarChartOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="Total Found Items"
                value={stats.totalFound || 0}
                prefix={<BarChartOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="Pending Claims"
                value={stats.pendingClaims || 0}
                prefix={<CheckCircleOutlined />}
                valueStyle={{ color: '#faad14' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card>
              <Statistic
                title="Total Users"
                value={stats.totalUsers || 0}
                prefix={<BarChartOutlined />}
              />
            </Card>
          </Col>
        </Row>

        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
            <Title level={4} style={{ margin: 0 }}>Manage Items</Title>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setItemType('found');
                setModalVisible(true);
              }}
              size="large"
            >
              Add Found Item
            </Button>
          </div>

          <Tabs items={tabItems} />
        </Card>

        <Modal
          title="Add Found Item"
          open={modalVisible}
          onCancel={() => {
            setModalVisible(false);
            form.resetFields();
          }}
          footer={null}
          width={600}
        >
          <Form
            form={form}
            layout="vertical"
            onFinish={handleCreateFoundItem}
          >
            <Form.Item
              name="name"
              label="Item Name"
              rules={[{ required: true, message: 'Please enter item name!' }]}
            >
              <Input placeholder="Enter item name" />
            </Form.Item>

            <Form.Item
              name="category"
              label="Category"
              rules={[{ required: true, message: 'Please select category!' }]}
            >
              <Select placeholder="Select category">
                <Option value="Electronics">Electronics</Option>
                <Option value="Clothing">Clothing</Option>
                <Option value="Books">Books</Option>
                <Option value="Accessories">Accessories</Option>
                <Option value="Documents">Documents</Option>
                <Option value="Other">Other</Option>
              </Select>
            </Form.Item>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  name="location"
                  label="Location"
                  rules={[{ required: true, message: 'Please enter location!' }]}
                >
                  <Input placeholder="Where was it found?" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="date"
                  label="Date Found"
                  rules={[{ required: true, message: 'Please select date!' }]}
                >
                  <DatePicker style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              name="description"
              label="Description"
              rules={[{ required: true, message: 'Please enter description!' }]}
            >
              <TextArea rows={4} placeholder="Describe the item..." />
            </Form.Item>

            <Form.Item>
              <Button type="primary" htmlType="submit" block loading={loading} size="large">
                Create Item
              </Button>
            </Form.Item>
          </Form>
        </Modal>

        <Modal
          title={`Edit ${itemType === 'found' ? 'Found' : 'Lost'} Item`}
          open={editModalVisible}
          onCancel={() => {
            setEditModalVisible(false);
            setEditingItem(null);
            editForm.resetFields();
          }}
          footer={null}
          width={600}
        >
          <Form
            form={editForm}
            layout="vertical"
            onFinish={handleUpdateItem}
          >
            <Form.Item
              name="name"
              label="Item Name"
              rules={[{ required: true, message: 'Please enter item name!' }]}
            >
              <Input placeholder="Enter item name" />
            </Form.Item>

            <Form.Item
              name="category"
              label="Category"
              rules={[{ required: true, message: 'Please select category!' }]}
            >
              <Select placeholder="Select category">
                <Option value="Electronics">Electronics</Option>
                <Option value="Clothing">Clothing</Option>
                <Option value="Books">Books</Option>
                <Option value="Accessories">Accessories</Option>
                <Option value="Documents">Documents</Option>
                <Option value="Other">Other</Option>
              </Select>
            </Form.Item>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  name="location"
                  label="Location"
                  rules={[{ required: true, message: 'Please enter location!' }]}
                >
                  <Input placeholder="Location" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="date"
                  label={itemType === 'found' ? 'Date Found' : 'Date Lost'}
                  rules={[{ required: true, message: 'Please select date!' }]}
                >
                  <DatePicker style={{ width: '100%' }} />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item
              name="description"
              label="Description"
              rules={[{ required: true, message: 'Please enter description!' }]}
            >
              <TextArea rows={4} placeholder="Description" />
            </Form.Item>

            {itemType === 'found' && (
              <Form.Item
                name="status"
                label="Status"
              >
                <Select>
                  <Option value="available">Available</Option>
                  <Option value="claimed">Claimed</Option>
                </Select>
              </Form.Item>
            )}

            {itemType === 'lost' && (
              <Form.Item
                name="status"
                label="Status"
              >
                <Select>
                  <Option value="pending">Pending</Option>
                  <Option value="found">Found</Option>
                  <Option value="claimed">Claimed</Option>
                </Select>
              </Form.Item>
            )}

            <Form.Item>
              <Button type="primary" htmlType="submit" block loading={loading} size="large">
                Update Item
              </Button>
            </Form.Item>
          </Form>
        </Modal>
      </Content>
    </Layout>
  );
};

export default AdminDashboard;

