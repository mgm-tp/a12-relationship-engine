// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import React from "react";
import { ThemeProvider, StyleSheetManager } from "styled-components";

import { GlobalStyles, type Container, shouldForwardProp } from "@com.mgmtp.a12.widgets/widgets-core";
import { addWrapper, type A12ApplicationConfig } from "@com.mgmtp.a12.client/client-core";

import { useShowcaseContext, THEMES, ShowcaseContextProvider } from "../../context.js";

export { THEMES, useShowcaseContext };

export const ThemeContextProvider: React.FC<Container> = ({ children }) => {
	const theme = useShowcaseContext((context) => context.theme);

	return (
		<StyleSheetManager shouldForwardProp={shouldForwardProp}>
			<ThemeProvider theme={THEMES[theme]}>
				<GlobalStyles />
				{children}
			</ThemeProvider>
		</StyleSheetManager>
	);
};

/**
 * Wraps the application with the ShowcaseContextProvider (outer) for theme state management
 */
export const withShowcaseContext = <T extends A12ApplicationConfig>(cfg: T) =>
	addWrapper<T>(ShowcaseContextProvider, "outer")(cfg);

/**
 * Wraps the application with the ThemeContextProvider for styled-components theming
 */
export const withTheme = <T extends A12ApplicationConfig>(cfg: T) => addWrapper<T>(ThemeContextProvider)(cfg);
