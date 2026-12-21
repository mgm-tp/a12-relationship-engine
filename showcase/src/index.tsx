// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

// These imports must stay at the top because they define globals
import "./config/dev.config.js";

import React from "react";
import * as ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { StyleSheetManager, ThemeProvider } from "styled-components";
import "@com.mgmtp.a12.widgets/widgets-core/lib/theme/basic.css";

import { shouldForwardProp, SizeContext, useWindowSize, GlobalStyles } from "@com.mgmtp.a12.widgets/widgets-core";
import { loadDataServicesConfiguration } from "@com.mgmtp.a12.dataservices/dataservices-access";

import { setup } from "./appsetup.js";
import { ShowcaseContextProvider, THEMES, useShowcaseContext } from "./context.js";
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
