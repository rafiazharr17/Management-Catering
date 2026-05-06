const { asyncHandler } = require('../middlewares/errorHandler.middleware');
const { supabaseAdmin } = require('../config/supabase');

const getStats = asyncHandler(async (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  const thisMonthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();

  const [
    { count: totalOrders },
    { count: pendingOrders },
    { data: revenueData },
    { count: totalCustomers },
    { count: todayOrders },
  ] = await Promise.all([
    supabaseAdmin.from('orders').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    supabaseAdmin.from('orders').select('total_amount').eq('status', 'completed'),
    supabaseAdmin.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'customer'),
    supabaseAdmin.from('orders').select('*', { count: 'exact', head: true }).gte('created_at', today),
  ]);

  const totalRevenue = revenueData?.reduce((sum, o) => sum + parseFloat(o.total_amount), 0) || 0;

  const { data: monthRevData } = await supabaseAdmin
    .from('orders').select('total_amount').eq('status', 'completed').gte('created_at', thisMonthStart);
  const monthRevenue = monthRevData?.reduce((sum, o) => sum + parseFloat(o.total_amount), 0) || 0;

  res.json({
    success: true,
    data: { totalOrders, pendingOrders, totalRevenue, monthRevenue, totalCustomers, todayOrders },
  });
});

const getRevenue = asyncHandler(async (req, res) => {
  const { period = 'monthly', year = new Date().getFullYear() } = req.query;

  const { data, error } = await supabaseAdmin.rpc('get_revenue_chart', { p_year: parseInt(year), p_period: period });
  if (error) {
    // Fallback: manual query
    const { data: orders } = await supabaseAdmin
      .from('orders')
      .select('total_amount,created_at')
      .eq('status', 'completed')
      .gte('created_at', `${year}-01-01`)
      .lte('created_at', `${year}-12-31`);

    const monthly = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      revenue: orders?.filter((o) => new Date(o.created_at).getMonth() === i)
        .reduce((s, o) => s + parseFloat(o.total_amount), 0) || 0,
    }));
    return res.json({ success: true, data: monthly });
  }
  res.json({ success: true, data });
});

const getRecentOrders = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('orders')
    .select('id,order_number,status,total_amount,created_at,profiles!user_id(full_name)')
    .order('created_at', { ascending: false })
    .limit(10);
  if (error) throw error;
  res.json({ success: true, data });
});

const getTopMenus = asyncHandler(async (req, res) => {
  const { data, error } = await supabaseAdmin
    .from('order_items')
    .select('menu_id,menu_name,quantity,menus(image_url,price)')
    .order('quantity', { ascending: false })
    .limit(5);
  if (error) throw error;
  // Aggregate by menu
  const menuMap = {};
  data?.forEach((item) => {
    if (!menuMap[item.menu_id]) {
      menuMap[item.menu_id] = { menu_id: item.menu_id, name: item.menu_name, total_quantity: 0, image_url: item.menus?.image_url, price: item.menus?.price };
    }
    menuMap[item.menu_id].total_quantity += item.quantity;
  });
  res.json({ success: true, data: Object.values(menuMap).sort((a, b) => b.total_quantity - a.total_quantity).slice(0, 5) });
});

const getOrderStatusDistribution = asyncHandler(async (req, res) => {
  const statuses = ['pending', 'processing', 'cooking', 'delivering', 'completed', 'cancelled_by_customer', 'cancelled_by_admin'];
  const results = await Promise.all(
    statuses.map(async (status) => {
      const { count } = await supabaseAdmin.from('orders').select('*', { count: 'exact', head: true }).eq('status', status);
      return { status, count: count || 0 };
    })
  );
  res.json({ success: true, data: results });
});

module.exports = { getStats, getRevenue, getRecentOrders, getTopMenus, getOrderStatusDistribution };
