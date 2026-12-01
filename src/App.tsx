import {BrowserRouter, Link, Route, Routes, useNavigate} from 'react-router';
import {Component, Suspense} from 'react';
import type {PropsWithChildren} from 'react';
import {remotePage} from './federation';

const ProductsPage = remotePage('remoteProduct/Page'); // 这个products要和json文件的一致，RemotePageProps这里限制了
const OrdersPage = remotePage('remoteOrder/Page'); // 要和json文件的一致，RemotePageProps这里限制了
const FormPreview = remotePage('remote/FormPreview');

// const OrdersPage = remotePage('orders/Page');

class RemoteBoundary extends Component<PropsWithChildren> {
    state = {failed: false};

    static getDerivedStateFromError() {
        return {failed: true};
    }

    render() {
        if (this.state.failed) {
            return <p role="alert">页面加载失败，请确认对应的 Remote 已启动。</p>;
        }

        return this.props.children;
    }
}

function HomePage() {
    return (
        <>
            <h1>商城 Host</h1>
            <p>在这里浏览商品和查看订单。</p>
        </>
    );
}

function NotFoundPage() {
    return (
        <>
            <h1>页面不存在</h1>
            <Link to="/">返回首页</Link>
        </>
    );
}

function AppRoutes() {
    const navigate = useNavigate();
    return (
        <>
            <header>
                <nav aria-label="商城导航">
                    <Link to="/">首页</Link>{' '}
                    <Link to="/products">商品</Link>{' '}
                    <Link to="/orders">订单</Link>
                </nav>
            </header>

            <main>
                <Suspense fallback={<p role="status">正在加载页面…</p>}>
                    <Routes>
                        <Route path="/" element={<HomePage/>}/>
                        <Route path="/products"
                               element={
                                   <RemoteBoundary key="products">
                                       <ProductsPage onGo2AnotherPage={() => navigate('/orders')}/>
                                   </RemoteBoundary>
                               }/>
                        <Route path="/orders"
                               element={
                                   <RemoteBoundary key="orders">
                                       <OrdersPage onGo2AnotherPage={() => navigate('/products')}/>
                                   </RemoteBoundary>
                               }/>
                        <Route path="remote"
                               element={<RemoteBoundary key="remote">
                                   <FormPreview/>
                               </RemoteBoundary>}
                        />
                        <Route path="*" element={<NotFoundPage/>}/>
                    </Routes>
                </Suspense>
            </main>
        </>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <AppRoutes/>
        </BrowserRouter>
    );
}