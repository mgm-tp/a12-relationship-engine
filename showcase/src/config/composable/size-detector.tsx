// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";

import { type Container, SizeContext, useWindowSize } from "@com.mgmtp.a12.widgets/widgets-core";
import { addWrapper, type A12ApplicationConfig } from "@com.mgmtp.a12.client/client-core";

export const SizeProvider: React.FC<Container> = ({ children }) => {
	const { breakPoint } = useWindowSize();

	return <SizeContext.Provider value={{ currentSize: breakPoint.size }}>{children}</SizeContext.Provider>;
};

/**
 * Wraps the application with the SizeProvider for responsive breakpoint detection
 */
export const withSizeDetector = <T extends A12ApplicationConfig>(cfg: T) => addWrapper<T>(SizeProvider, "outer")(cfg);
