// SPDX-License-Identifier: EUPL-1.2 OR LicenseRef-commercial
// Copyright (c) 2012-2026 mgm technology partners GmbH
// See LICENSE file for details. For commercial licensing: a12-license@mgm-tp.com

import type { PropsWithChildren } from "react";
import { Provider } from "react-redux";

import type { MockStore } from "redux-mock-store";
import { ThemeProvider, StyleSheetManager } from "styled-components";

import {
	type Locale,
	defaultDataFormats,
	defaultValueConversion,
	defaultLocalizerFactory
} from "@com.mgmtp.a12.utils/utils-localization";
import { LocalizerContext, type LocalizerContextProps } from "@com.mgmtp.a12.utils/utils-localization-react";
import {
	SizeContext,
	GlobalStyles,
	getBaseTheme,
	useWindowSize,
	shouldForwardProp,
	type SizeContextProps
} from "@com.mgmtp.a12.widgets/widgets-core";

import { createGeneralStore } from "../../mocks/store/store.js";

const baseTheme = getBaseTheme();

export function TestWrapper(props: PropsWithChildren & { store?: MockStore<object> }): React.ReactNode {
	const store = props.store ?? createGeneralStore();

	return (
		<Provider store={store}>
			<TestInnerWrapper>{props.children}</TestInnerWrapper>
		</Provider>
	);
}

function TestInnerWrapper(props: PropsWithChildren) {
	const windowSize = useWindowSize();
	const sizeContextValue: SizeContextProps = { currentSize: windowSize.breakPoint.size };

	const locale: Locale = { language: "en", country: "US" };
	const dataFormats = defaultDataFormats(locale);
	const conversion = defaultValueConversion(dataFormats);
	const localizerContextValue: LocalizerContextProps = {
		locale,
		dataFormats,
		conversion,
		localizer: defaultLocalizerFactory({
			locale,
			conversion,
			dataFormats
		})
	};

	return (
		<SizeContext.Provider value={sizeContextValue}>
			<StyleSheetManager shouldForwardProp={shouldForwardProp}>
				<ThemeProvider theme={baseTheme}>
					<GlobalStyles />
					<LocalizerContext.Provider value={localizerContextValue}>{props.children}</LocalizerContext.Provider>
				</ThemeProvider>
			</StyleSheetManager>
		</SizeContext.Provider>
	);
}
