#### Disclaimer

The software and code contained in this repository are generated as a result of creative work and intended for research purposes. The software and code functionalities never collect any user data or personal data.

#### What the extension reads and sends

- It only reads a page when you click the extension icon on it. It looks for DOIs in the page and nothing leaves your browser at that point.
- When you pick a DOI to evaluate, that DOI (and only that) is sent to the [OSTrails FAIR Core tests](https://tools.ostrails.eu/champion/) at `tests.ostrails.eu`. Their service then looks up the DOI on the web.
- Results are kept in your browser for 24 hours and then deleted. There is no account, no tracking and no server of our own.
