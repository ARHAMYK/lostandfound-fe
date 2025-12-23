import { useState, useEffect } from 'react';
import {
  Layout, Card, Button, Form, Input, Select, DatePicker, Modal, Table, Tag, Space,
  Typography, message, Tabs, Empty, Row, Col, Statistic
} from 'antd';
import {
  PlusOutlined, SearchOutlined, EyeOutlined, CheckCircleOutlined,
  ClockCircleOutlined, FileTextOutlined
} from '@ant-design/icons';
import api from '../config/axios';
import { useAuth } from '../context/AuthContext';
import dayjs from 'dayjs';

const { Header, Content } = Layout;
const { Title, Text } = Typography;
const { TextArea } = Input;
const { Option } = Select;

const UserDashboard = () => {
  const { user, logout } = useAuth();
  const [lostItems, setLostItems] = useState([]);
  const [foundItems, setFoundItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [form] = Form.useForm();

  useEffect(() => {
    fetchLostItems();
    fetchFoundItems();
  }, []);

  const fetchLostItems = async () => {
    try {
      const response = await api.get('/items/lost/my-items');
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
      
      const response = await api.get('/items/found', { params });
      setFoundItems(response.data);
    } catch (error) {
      message.error('Failed to fetch found items');
    }
  };

  useEffect(() => {
    fetchFoundItems();
  }, [searchText, categoryFilter]);

  const handleSubmitLostItem = async (values) => {
    setLoading(true);
    try {
      await api.post('/items/lost', {
        ...values,
        date: values.date.format('YYYY-MM-DD')
      });
      message.success('Lost item reported successfully!');
      form.resetFields();
      setModalVisible(false);
      fetchLostItems();
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to report lost item');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestClaim = async (itemId, lostItemId = null) => {
    try {
      await api.post(`/items/found/${itemId}/claim`, { lostItemId });
      message.success('Claim request submitted successfully!');
      fetchFoundItems();
    } catch (error) {
      message.error(error.response?.data?.message || 'Failed to submit claim request');
    }
  };

  const viewItemDetails = async (itemId) => {
    try {
      const response = await api.get(`/items/found/${itemId}`);
      setSelectedItem(response.data);
      setDetailModalVisible(true);
    } catch (error) {
      message.error('Failed to fetch item details');
    }
  };

  // Helper function to check if current user has already submitted a claim request
  const hasUserClaimed = (item) => {
    if (!item.claimRequests || !user) return false;
    
    // Get current user ID - handle both _id (from /auth/me) and id (from login/signup)
    const currentUserId = (user.id || user._id)?.toString();
    if (!currentUserId) return false;
    
    return item.claimRequests.some(
      request => {
        // Handle both populated user object and ObjectId string
        const requestUserId = request.user?._id || request.user;
        const requestUserIdStr = requestUserId?.toString();
        return requestUserIdStr === currentUserId;
      }
    );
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
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const colors = {
          pending: 'orange',
          found: 'green',
          claimed: 'blue'
        };
        return <Tag color={colors[status]}>{status.toUpperCase()}</Tag>;
      }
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
      title: 'Actions',
      key: 'actions',
      render: (_, record) => {
        const userHasClaimed = hasUserClaimed(record);
        return (
          <Space>
            <Button
              icon={<EyeOutlined />}
              onClick={() => viewItemDetails(record._id)}
              size="small"
            >
              View
            </Button>
            {record.status === 'available' && !userHasClaimed && (
              <Button
                type="primary"
                icon={<CheckCircleOutlined />}
                onClick={() => handleRequestClaim(record._id)}
                size="small"
              >
                Claim
              </Button>
            )}
            {userHasClaimed && (
              <Tag color="orange">Claim Requested</Tag>
            )}
          </Space>
        );
      }
    },
  ];

  const tabItems = [
    {
      key: 'found',
      label: 'Found Items',
      children: (
        <div>
          <Row gutter={16} style={{ marginBottom: 16 }}>
            <Col xs={24} sm={12} md={12}>
              <Input
                placeholder="Search items..."
                prefix={<SearchOutlined />}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                allowClear
              />
            </Col>
            <Col xs={24} sm={12} md={12}>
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
          </Row>
          <Table
            columns={foundItemsColumns}
            dataSource={foundItems}
            rowKey="_id"
            pagination={{ pageSize: 10 }}
            locale={{ emptyText: <Empty description="No found items" /> }}
          />
        </div>
      )
    },
    {
      key: 'lost',
      label: 'My Lost Items',
      children: (
        <Table
          columns={lostItemsColumns}
          dataSource={lostItems}
          rowKey="_id"
          pagination={{ pageSize: 10 }}
          locale={{ emptyText: <Empty description="No lost items reported" /> }}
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
          Lost & Found Portal
        </Title>
        <Space>
          <Text>Welcome, {user?.name}</Text>
          <Button onClick={logout}>Logout</Button>
        </Space>
      </Header>
      <Content style={{ padding: '24px', background: '#f0f2f5' }}>
        <Row gutter={16} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={12} md={8}>
            <Card>
              <Statistic
                title="My Lost Items"
                value={lostItems.length}
                prefix={<FileTextOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Card>
              <Statistic
                title="Pending Claims"
                value={lostItems.filter(item => item.status === 'pending').length}
                prefix={<ClockCircleOutlined />}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Card>
              <Statistic
                title="Available Found Items"
                value={foundItems.filter(item => item.status === 'available').length}
                prefix={<CheckCircleOutlined />}
              />
            </Card>
          </Col>
        </Row>

        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
            <Title level={4} style={{ margin: 0 }}>Items</Title>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setModalVisible(true)}
              size="large"
            >
              Report Lost Item
            </Button>
          </div>

          <Tabs items={tabItems} />
        </Card>

        <Modal
          title="Report Lost Item"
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
            onFinish={handleSubmitLostItem}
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
                  <Input placeholder="Where did you lose it?" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  name="date"
                  label="Date Lost"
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
                Submit
              </Button>
            </Form.Item>
          </Form>
        </Modal>

        <Modal
          title="Item Details"
          open={detailModalVisible}
          onCancel={() => setDetailModalVisible(false)}
          footer={null}
          width={600}
        >
          {selectedItem && (
            <div>
              <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                <div>
                  <Text strong>Name: </Text>
                  <Text>{selectedItem.name}</Text>
                </div>
                <div>
                  <Text strong>Category: </Text>
                  <Tag color="green">{selectedItem.category}</Tag>
                </div>
                <div>
                  <Text strong>Location: </Text>
                  <Text>{selectedItem.location}</Text>
                </div>
                <div>
                  <Text strong>Date Found: </Text>
                  <Text>{dayjs(selectedItem.date).format('MMMM DD, YYYY')}</Text>
                </div>
                <div>
                  <Text strong>Description: </Text>
                  <Text>{selectedItem.description}</Text>
                </div>
                <div>
                  <Text strong>Status: </Text>
                  <Tag color={selectedItem.status === 'available' ? 'green' : 'blue'}>
                    {selectedItem.status.toUpperCase()}
                  </Tag>
                </div>
                {selectedItem.status === 'available' && !hasUserClaimed(selectedItem) && (
                  <Button
                    type="primary"
                    block
                    icon={<CheckCircleOutlined />}
                    onClick={() => {
                      handleRequestClaim(selectedItem._id);
                      setDetailModalVisible(false);
                    }}
                  >
                    Request Claim
                  </Button>
                )}
                {hasUserClaimed(selectedItem) && (
                  <Tag color="orange" style={{ fontSize: '16px', padding: '8px 16px', textAlign: 'center', display: 'block' }}>
                    You have already submitted a claim request for this item
                  </Tag>
                )}
              </Space>
            </div>
          )}
        </Modal>
      </Content>
    </Layout>
  );
};

export default UserDashboard;

