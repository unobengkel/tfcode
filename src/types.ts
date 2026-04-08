/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Measurement {
  id: string;
  height: number;
  timestamp: Date;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}
