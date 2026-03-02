# Vendor Notes Web Application

A web application built with Django for managing vendors and their associated notes. It provides a clean, dynamic interface for CRUD (Create, Read, Update, Delete) operations, along with powerful data import and export capabilities.

## Features

* **Vendor & Note Management**: Full CRUD functionality for vendors and their related notes.
* **Dynamic UI**: The main page asynchronously loads notes when a vendor is selected, providing a smooth, single-page-like experience without full page reloads.
* **Data Export**: Export all vendor and note data into a multi-sheet Excel file (`.xlsx`) with a single click.
* **Data Import**: Import data from a single CSV file. The system intelligently handles:
  * Creating new vendors or updating existing ones based on name.
  * Adding new notes to the respective vendors.
    * Options to either **Add** to existing data or **Replace** all current data.
* **User-Friendly Dialogs**: Utilizes SweetAlert2 for modern, safe, and intuitive confirmation dialogs for import and delete actions.
* **Efficient Form Handling**: Uses Django Formsets to manage multiple notes efficiently on the vendor creation/editing page.
* **Clean Code Structure**: JavaScript logic is separated from HTML templates into dedicated static files for better maintainability and performance.

## Tech Stack

* **Backend**: Python, Django
* **Frontend**: HTML, CSS, Vanilla JavaScript
* **Libraries**:
  * `openpyxl`: For generating Excel files.
  * `SweetAlert2`: For beautiful and responsive alert dialogs.
  * `PapaParse`: For robust client-side CSV parsing.

## Local Setup and Installation

Follow these steps to get the project running on your local machine.

1. **Prerequisites**:
    * Python 3.x
    * `pip` (Python package installer)

2. **Clone the Repository**:

    ```bash
    git clone <repository-url>
    cd vendor_notes_web
    ```

3. **Create and Activate a Virtual Environment**:

    ```bash
    # For macOS/Linux
    python3 -m venv venv
    source venv/bin/activate

    # For Windows
    python -m venv venv
    .\venv\Scripts\activate
    ```

4. **Install Dependencies**:

    Install the required Python packages using pip:

    ```bash
    pip3 install -r requirements.txt
    ```

5. **Apply Database Migrations**:

    Initialize the database schema by running Django migrations:

    ```bash
    python3 manage.py migrate
    ```

6. **Collect Static Files**:

    Collect static files by running Django collectstatic:

    ```bash
    python3 manage.py collectstatic
    ```

7. **Setup the Development Environment Variable**:

    ```bash
    export GOOGLE_CLOUD_PROJECT=crafty-chiller-484010-j7
    export USE_CLOUD_SQL_AUTH_PROXY=true
    export DEBUG=true
    ```

8. **Start the Cloud SQL Auth Proxy**:

    In a separate terminal:

    ```bash
    ./cloud-sql-proxy crafty-chiller-484010-j7:us-central1:roach-postgresql-dev
    ```

9. **Run the Development Server**:

    Back to the origin terminal, Start the local development server:

    ```bash
    python3 manage.py runserver
    ```

10. **Access the Application**:

    Open your web browser and navigate to `http://127.0.0.1:8000/vendor_notes/`.

   ## Usage

   ### Importing Data

    To import data, prepare a CSV file with the following headers. The `vendor_name` and `title` fields are mandatory for each row.

    ```csv
    vendor_name,contact_email,phone,title,content,date
    ```

    * Click the **Import** button.
    * Select your CSV file.
    * Choose your desired import mode: **Add** or **Replace**.
