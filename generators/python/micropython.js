/**
 * Visual Blocks Language
 *
 * Copyright 2021 openblock.cc.
 * https://github.com/openblockcc/openblock-blocks
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
'use strict';

goog.provide('Blockly.Python.microPython');

goog.require('Blockly.Python');

// 1.0 设置模式
Blockly.Python['microPython_pin_setPinMode'] = function (block) {
  var pin = block.getFieldValue('PIN');// PIN 来自下拉菜单
  var mode = block.getFieldValue('MODE');// MODE 也是字段
  //Blockly.Python.imports_['machine_pin'] = 'from machine import Pin'; // 加入 import

  // 模式映射
  var modeArg = '';
  switch (mode) {
      case 'output':
      case 'OUTPUT':
          modeArg = 'Pin.OUT';
          break;
      case 'input':
      case 'INPUT':
          modeArg = 'Pin.IN';
          break;
      case 'INPUT_PULLUP':
          modeArg = 'Pin.IN, Pin.PULL_UP';
          break;
      case 'INPUT_PULLDOWN':
          modeArg = 'Pin.IN, Pin.PULL_DOWN';
          break;
      default:
          modeArg = 'Pin.IN';
          break;
  }
  // 生成最终语句
  var code = "pin" + pin + "= Pin(" + pin + ", " + modeArg + ")\n";
  return code;
};

// 2.0 设置输出电平
Blockly.Python['microPython_pin_setDigitalOutput'] = function(block) {
  var pin = block.getFieldValue('PIN');
  var level = Blockly.Python.valueToCode(block, 'LEVEL', Blockly.Python.ORDER_FUNCTION_CALL) || 'LOW';
  var code = "pin" + pin + ".value(" + level + ")\n";

  return code;
};

// 2.1 输出电平的菜单栏
Blockly.Python['microPython_pin_menu_level'] = function(block) {
  var code = block.getFieldValue('level') || '0';
  return [code, Blockly.Python.ORDER_ATOMIC];
};

// 3.0 设置PWM输出
Blockly.Python['microPython_pin_setPwmOutput'] = function(block) {
  var pin = block.getFieldValue('PIN');
  var out = Blockly.Python.valueToCode(block, 'OUT', Blockly.Python.ORDER_FUNCTION_CALL) || '0';

  var code = "pwm" + pin + " = PWM(Pin(" + pin + "))\n"; // 不使用关键字参数
  code += "pwm" + pin + ".freq(490)\n";                // 单独设置频率
  code += "pwm" + pin + ".duty_u16(" + out + ")\n";   // 设置占空比

  return code;
};

// 4.0 读取指定数字引脚的值
Blockly.Python['microPython_pin_readDigitalPin'] = function(block) {
  var pin = block.getFieldValue('PIN') || '0';
  var code = "pin" + pin + ".value()";
  return [code, Blockly.Python.ORDER_ATOMIC];
};

// 5.0 读取模拟引脚的值
Blockly.Python['microPython_pin_readAnalogPin'] = function(block) {
  var pin = block.getFieldValue('PIN') || '0';

  Blockly.Python.definitions_['adc' + pin] = 'adc' + pin + ' = ADC(Pin(' + pin + '))';
  var code = "adc" + pin + ".read_u16()";

  return [code, Blockly.Python.ORDER_ATOMIC];
};

// 6.0 舵机控制
Blockly.Python['microPython_pin_setServoOutput'] = function(block) {
  var pin = block.getFieldValue('PIN') || '0';
  var angle = Blockly.Python.valueToCode(block, 'OUT', Blockly.Python.ORDER_UNARY_POSTFIX) || '0';

  Blockly.Python.definitions_['getServoPulse'] = `
  def getServoPulse(angle):
    SERVO_MIN_PULSE_WIDTH = 544
    SERVO_MAX_PULSE_WIDTH = 2400
  
    if(angle > 180):
      angle = 180
    elif(angle < 0):
      angle = 0
    return int((SERVO_MIN_PULSE_WIDTH + (SERVO_MAX_PULSE_WIDTH - SERVO_MIN_PULSE_WIDTH) * angle / 180) / (200 * 100 / 65535))
  `.trim();

  Blockly.Python.definitions_['pwm' + pin] = `
pwm${pin} = PWM(Pin(${pin}))
pwm${pin}.freq(50)
`.trim();
  
  // 生成设置角度代码
  var code = 'pwm' + pin + '.duty_u16(getServoPulse(' + angle + '))\n';
  
  return code;
};

// 7.0 串口初始化
Blockly.Python['microPython_serial_multiSerialBegin'] = function(block) {
  
  // 获取积木参数
  var serialNo = block.getFieldValue('NO');   // 串口号
  var baudrate = block.getFieldValue('VALUE'); // 波特率
  var rxPin = block.getFieldValue('RX');      // RX 引脚
  var txPin = block.getFieldValue('TX');      // TX 引脚

  // 构造 MicroPython UART 初始化代码
  // 树莓派 Pico 使用 machine.UART
  var code = 'uart' + serialNo + ' = UART(' + serialNo + ', baudrate=' + baudrate + 
             ', tx=Pin(' + txPin + '), rx=Pin(' + rxPin + '))\n';
  return code;
};

// 8.0 串口打印
Blockly.Python['microPython_serial_multiSerialPrint'] = function(block) {
  // 获取串口编号
  var serialNo = block.getFieldValue('NO'); 
    
  // 获取要输出的内容
  var value = Blockly.Python.valueToCode(block, 'VALUE', Blockly.Python.ORDER_NONE) || "''";

  // 获取换行方式
  var eol = block.getFieldValue('EOL');

  // 处理行结束符
  var end = '';
  if (eol === 'warp') {        // 换行
      end = '\\r\\n';
  } else if (eol === 'noWarp') { // 不换行
      end = '';
  } else {                     // 其他扩展
      end = eol;
  }

  // 生成代码 uartX.write(...)
  var code = 'uart' + serialNo + '.write(str(' + value + ') + "' + end + '")\n';
  return code;
};

// 9.0 串口接收
Blockly.Python['microPython_serial_multiSerialReadBytes'] = function(block) {
  // 获取串口编号
  var serialNo = block.getFieldValue('NO'); 

  // 读取所有可用数据
  var code = 'uart' + serialNo + '.read()';  // 默认读取所有可用数据
  
  // 返回代码，并要求在调用该函数时传递变量
  return [code, Blockly.Python.ORDER_ATOMIC];
};

// 10.0 控制台输出
Blockly.Python['microPython_console_consolePrint'] = function(block) {
  // 获取用户输入的文本
  var text = Blockly.Python.valueToCode(block, 'TEXT', Blockly.Python.ORDER_NONE) || "''";  // 默认空字符串

  // 生成代码，使用 print() 输出到控制台
  var code = 'print(' + text + ')\n';
  return code;
};

// 11.0 控制台输入
Blockly.Python['microPython_console_consoleInput'] = function(block) {
    // 获取提示文本
    var text = Blockly.Python.valueToCode(block, 'TEXT', Blockly.Python.ORDER_NONE) || "''";  // 默认空字符串

    // 生成代码，使用 input() 获取用户输入
    var code = 'input(' + text + ')';  // 返回一个获取输入的表达式
    return [code, Blockly.Python.ORDER_ATOMIC];
};

