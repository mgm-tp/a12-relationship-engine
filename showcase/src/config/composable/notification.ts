// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import { NotificationViews, addWrapper, type A12ApplicationConfig } from "@com.mgmtp.a12.client/client-core";
/**
 * Wraps the application with the NotificationFrame for displaying notifications
 */
export const withNotification = <T extends A12ApplicationConfig>(cfg: T) => addWrapper<T>(NotificationViews.Frame)(cfg);
