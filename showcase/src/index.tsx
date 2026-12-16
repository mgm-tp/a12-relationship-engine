// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// These imports must stay at the top because they define globals
import "./config/dev.config.js";
import "@com.mgmtp.a12.widgets/widgets-core/styles/basic.css";

import React from "react";
import { Provider } from "react-redux";

import * as ReactDOM from "react-dom/client";
import { ThemeProvider, StyleSheetManager } from "styled-components";

import { loadDataServicesConfiguration } from "@com.mgmtp.a12.dataservices/dataservices-access";
import { SizeContext, GlobalStyles, useWindowSize, shouldForwardProp } from "@com.mgmtp.a12.widgets/widgets-core";

import { setup } from "./appsetup.js";
import { THEMES, useShowcaseContext, ShowcaseContextProvider } from "./context.js";
import { Page } from "./page.js";

const { store, initialStoreActions } = setup();
loadDataServicesConfiguration(store);

const ResizablePage = () => {
	const { breakPoint } = useWindowSize();

	return (
		<SizeContext.Provider value={{ currentSize: breakPoint.size }}>
			<Page initialStoreActions={initialStoreActions} />
		</SizeContext.Provider>
	);
};

function StyledPage(): React.ReactNode {
	const theme = useShowcaseContext((context) => context.theme);

	return (
		<StyleSheetManager shouldForwardProp={shouldForwardProp}>
			<ThemeProvider theme={THEMES[theme]}>
				<GlobalStyles />
				<ResizablePage />
			</ThemeProvider>
		</StyleSheetManager>
	);
}

const mountPoint = document.createElement("div");
mountPoint.classList.add("base");
document.body.appendChild(mountPoint);

ReactDOM.createRoot(mountPoint).render(
	<Provider store={store}>
		<ShowcaseContextProvider>
			<StyledPage />
		</ShowcaseContextProvider>
	</Provider>
);
