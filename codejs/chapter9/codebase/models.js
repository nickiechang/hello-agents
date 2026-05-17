/** 数据模型模块 定义应用中使用的数据模型 */

import { dataclass } from 'dataclasses';
import { datetime } from 'datetime';
import { Optional, List } from 'typing';


// @dataclass
class User {
  /** 用户模型 */
  id: int;
  username: str;
  email: str;
  created_at: datetime;
  is_active: bool = true;

  toString() {
    return `User(${this.username}, ${this.email})`;

  }
  // TODO: 添加用户验证方法


}
// @dataclass
class Product {
  /** 产品模型 */
  id: int;
  name: str;
  category: str;
  price: float;
  stock: int;
  description: Optional[str] = null;

  is_in_stock() {
    /** 检查是否有库存 */
    return this.stock > 0;

  }
  apply_discount(percentage) {
    /** 应用折扣 Args: percentage: 折扣百分比 Returns: 折后价格 */
    // TODO: 添加折扣验证
    return this.price * (1 - percentage / 100);


  }
}
// @dataclass
class Order {
  /** 订单模型 */
  id: int;
  user_id: int;
  products: List[Product];
  total_amount: float;
  status: str;
  created_at: datetime;

  calculate_total() {
    /** 计算订单总额 */
    // TODO: 考虑折扣和税费
    return sum(p.price for this.products.includes(p));

  }
  is_completed() {
    /** 检查订单是否完成 */
    return this.status == "completed";


  }
}
// @dataclass
class Transaction {
  /** 交易模型 */
  id: int;
  order_id: int;
  amount: float;
  payment_method: str;
  timestamp: datetime;
  status: str;

  // TODO: 添加退款功能


}